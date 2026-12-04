import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import Icon from "@/shared/components/ui/Icon";
import { notify } from "@/shared/components/ui/Notification";
import { downloadFile, projectFilename } from "@/shared/downloadFile";
import { pythonFilename } from "@/core/python/source.js";
import { highlightPython } from "@/core/python/syntax.js";
import { compilePython } from "@/core/python/compile.js";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import ProgramModal from "@/shared/components/editor/ProgramModal/index.jsx";
import projectsModel from "../../models/ProjectsModel.js";
import "./style.scss";

const indent = "    ";

function highlightSource(source, ranges) {
  const parts = [];
  let offset = 0;

  for (const { from, to, className } of ranges) {
    if (from > offset) parts.push(source.slice(offset, from));
    parts.push(<span key={from} className={className}>{source.slice(from, to)}</span>);
    offset = to;
  }

  parts.push(source.slice(offset), "\n");
  return parts;
}

function indentGuides(lines) {
  return lines.map((line, index) => {
    let columns = 0;
    for (const character of line) {
      if (character === " ") columns++;
      else if (character === "\t") columns += indent.length - columns % indent.length;
      else break;
    }
    const width = columns - columns % indent.length;
    if (!width) return null;
    return <span key={index} style={{ top: `calc(${index} * 1lh)`, width: `${width}ch` }} />;
  });
}

function lineStartAt(value, offset) {
  return offset === 0 ? 0 : value.lastIndexOf("\n", offset - 1) + 1;
}

function changeIndentation(field, outdent) {
  const { value, selectionStart, selectionEnd, selectionDirection } = field;
  const start = lineStartAt(value, selectionStart);
  const last = lineStartAt(value, Math.max(selectionStart, selectionEnd - 1));
  const newline = value.indexOf("\n", last);
  const end = newline === -1 ? value.length : newline;
  const lines = value.slice(start, end).split("\n");
  let offset = start;
  let nextStart = selectionStart;
  let nextEnd = selectionEnd;

  const replacement = lines.map((line) => {
    const removed = outdent ? (line.match(/^(?: {0,3}\t| {1,4})/)?.[0].length ?? 0) : 0;
    const added = outdent ? "" : indent;
    if (selectionStart >= offset) {
      nextStart += added.length - Math.min(removed, selectionStart - offset);
    }
    nextEnd += added.length - Math.min(removed, selectionEnd - offset);
    offset += line.length + 1;
    return added + line.slice(removed);
  }).join("\n");

  if (replacement === value.slice(start, end)) return false;
  field.setRangeText(replacement, start, end);
  field.setSelectionRange(nextStart, nextEnd, selectionDirection);
  return true;
}

export function PythonEditor({ project }) {
  const [source, setSource] = useState(project.source);
  const [errorLine, setErrorLine] = useState(null);
  const latestSource = useRef(source);
  const sourceField = useRef(null);
  const code = useRef(null);
  const dismissBuildError = useRef(null);
  const preview = useRef(null);
  const gutter = useRef(null);
  const highlighting = useMemo(() => {
    const ranges = highlightPython(source);
    const lines = source.split("\n");
    return {
      ranges,
      parts: highlightSource(source, ranges),
      guides: indentGuides(lines),
      lineNumbers: lines.map((_, index) => index + 1).join("\n"),
    };
  }, [source]);

  function saveSource() {
    projectsModel.savePythonSource(project.id, latestSource.current);
  }

  useEffect(() => {
    document.title = `${project.name} [Нерпа]`;
  }, [project.name]);

  useEffect(() => {
    window.addEventListener("pagehide", saveSource);
    return () => {
      window.removeEventListener("pagehide", saveSource);
      dismissBuildError.current?.();
      saveSource();
    };
  }, [project.id]);

  function showBuildError(error) {
    setErrorLine(error.line ?? null);
    dismissBuildError.current = notify({
      title: error.message,
      tone: "error",
      duration: 6000,
      onActivate: error.offset === undefined ? undefined : () => {
        const field = sourceField.current;
        if (!field) return;
        field.focus({ preventScroll: true });
        field.setSelectionRange(error.offset, error.offset);
        const style = getComputedStyle(field);
        const top = parseFloat(style.paddingTop) + (error.line - 1) * parseFloat(style.lineHeight);
        field.scrollTop = Math.max(0, top - field.clientHeight / 2);
        syncScroll(field);
      },
    });
  }

  function clearBuildError() {
    dismissBuildError.current?.();
    dismissBuildError.current = null;
    setErrorLine(null);
  }

  function buildProgram() {
    clearBuildError();
    return compilePython(sourceField.current.value);
  }

  function exportSource() {
    downloadFile(new Blob([source], { type: "text/x-python;charset=utf-8" }), pythonFilename);
  }

  function exportProject() {
    const file = new Blob([JSON.stringify({ ...project, source }, null, 2)], { type: "application/json" });
    downloadFile(file, projectFilename(project.name, "json"));
  }

  function syncScroll({ scrollLeft, scrollTop }) {
    preview.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    gutter.current.style.transform = `translateY(${-scrollTop}px)`;
    code.current.style.setProperty("--editor-scroll-top", `${scrollTop}px`);
  }

  function updateSource(event) {
    clearBuildError();
    latestSource.current = event.currentTarget.value;
    setSource(latestSource.current);
  }

  function handleSourceKeyDown(event) {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== "Tab" && event.key !== "Enter") return;

    const field = event.currentTarget;
    const { value, selectionStart, selectionEnd } = field;
    if (event.key === "Tab" && (event.shiftKey || selectionStart !== selectionEnd)) {
      if (!changeIndentation(field, event.shiftKey)) return;
      event.preventDefault();
      updateSource(event);
      syncScroll(field);
      return;
    }
    if (event.shiftKey) return;
    let insertion = indent;
    if (event.key === "Enter") {
      const lineStart = lineStartAt(value, selectionStart);
      const prefix = value.slice(lineStart, selectionStart);
      const indentation = prefix.match(/^[ \t]*/)[0];
      const ranges = value === source ? highlighting.ranges : highlightPython(value);
      const comment = ranges.find(({ from, className }) =>
        from >= lineStart && from < selectionStart && className === "tok-comment");
      const code = prefix.slice(0, comment ? comment.from - lineStart : prefix.length).trimEnd();
      const colon = lineStart + code.length - 1;
      const inString = code.endsWith(":") && ranges.some(({ from, to, className }) =>
        from <= colon && colon < to && className === "tok-string");
      insertion = "\n" + indentation + (code.endsWith(":") && !inString ? indent : "");
    }

    event.preventDefault();
    field.setRangeText(insertion, selectionStart, selectionEnd, "end");
    updateSource(event);
    syncScroll(field);
  }

  return (
    <div className="python-editor">
      <div className="toolbar" role="group" aria-label="Действия с файлом">
        <a href="/" aria-label="Главная" title="Главная">
          <Icon name="home" />
        </a>
        <ProgramModal projectName={project.name} build={buildProgram} onBuildError={showBuildError}
          shortcutTarget={sourceField} />
        <ToolbarButton icon="download" label="Скачать main.py" onClick={exportSource}>.py</ToolbarButton>
        <ToolbarButton icon="download" label="Экспортировать проект" onClick={exportProject}>.json</ToolbarButton>
        <a href="/docs/projects/python/index.html" target="_blank" rel="noopener"
          aria-label="Справка Python (новая вкладка)" title="Справка Python">
          <Icon name="book" />
        </a>
        <span className="python-editor-filename">{pythonFilename}</span>
      </div>
      <div className="python-editor-document">
        <div className="python-editor-gutter" aria-hidden="true">
          <pre ref={gutter}>{highlighting.lineNumbers}</pre>
        </div>
        <div className="python-editor-code" ref={code}>
          {errorLine !== null && (
            <div className="python-editor-error-line" aria-hidden="true"
              style={{ "--error-line": errorLine - 1 }} />
          )}
          <div className="python-editor-preview" aria-hidden="true">
            <pre ref={preview}><span className="python-editor-indent-guides">{highlighting.guides}</span>{highlighting.parts}</pre>
          </div>
          <textarea
            ref={sourceField}
            className="python-editor-source"
            aria-label={pythonFilename}
            spellcheck={false}
            autoCapitalize="off"
            autoComplete="off"
            wrap="off"
            value={source}
            onInput={updateSource}
            onKeyDown={handleSourceKeyDown}
            onScroll={(event) => syncScroll(event.currentTarget)}
            onBlur={saveSource}
          />
        </div>
      </div>
    </div>
  );
}
