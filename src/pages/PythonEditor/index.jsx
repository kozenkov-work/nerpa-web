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

function highlightSource(source) {
  const parts = [];
  let offset = 0;

  for (const { from, to, className } of highlightPython(source)) {
    if (from > offset) parts.push(source.slice(offset, from));
    parts.push(<span key={from} className={className}>{source.slice(from, to)}</span>);
    offset = to;
  }

  parts.push(source.slice(offset), "\n");
  return parts;
}

export function PythonEditor({ project }) {
  const [source, setSource] = useState(project.source);
  const latestSource = useRef(source);
  const preview = useRef(null);
  const highlighted = useMemo(() => highlightSource(source), [source]);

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
      saveSource();
    };
  }, [project.id]);

  function showBuildError(error) {
    notify({ title: error.message, tone: "error", duration: 6000 });
  }

  function exportSource() {
    downloadFile(new Blob([source], { type: "text/x-python;charset=utf-8" }), pythonFilename);
  }

  function exportProject() {
    const file = new Blob([JSON.stringify({ ...project, source }, null, 2)], { type: "application/json" });
    downloadFile(file, projectFilename(project.name, "json"));
  }

  function syncScroll(event) {
    const { scrollLeft, scrollTop } = event.currentTarget;
    preview.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
  }

  return (
    <div className="python-editor">
      <div className="toolbar" role="group" aria-label="Действия с файлом">
        <a href="/" aria-label="Главная" title="Главная">
          <Icon name="home" />
        </a>
        <ProgramModal projectName={project.name} build={() => compilePython(source)} onBuildError={showBuildError} />
        <ToolbarButton icon="download" label="Скачать main.py" onClick={exportSource}>.py</ToolbarButton>
        <ToolbarButton icon="download" label="Экспортировать проект" onClick={exportProject}>.json</ToolbarButton>
        <span className="python-editor-filename">{pythonFilename}</span>
      </div>
      <div className="python-editor-document">
        <div className="python-editor-preview" aria-hidden="true">
          <pre ref={preview}>{highlighted}</pre>
        </div>
        <textarea
          className="python-editor-source"
          aria-label={pythonFilename}
          spellcheck={false}
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          value={source}
          onInput={(event) => {
            latestSource.current = event.currentTarget.value;
            setSource(latestSource.current);
          }}
          onScroll={syncScroll}
          onBlur={saveSource}
        />
      </div>
    </div>
  );
}
