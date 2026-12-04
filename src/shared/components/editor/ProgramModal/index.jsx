import { useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";

import Modal from "@/shared/components/ui/Modal";
import { notify } from "@/shared/components/ui/Notification";
import { downloadFile, projectFilename } from "@/shared/downloadFile";
import ToolbarButton from "../ToolbarButton.jsx";
import EmulatorModal from "./EmulatorModal.jsx";
import "./style.scss";

function paint(text) {
  const parts = [];
  const pattern = /"(?:\\.|[^"\\])*"/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(<span className="string">{match[0]}</span>);
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function highlight(program) {
  return program.split("\n").map((line, index) => {
    if (!line) return <div className="line" key={index} />;
    if (line.startsWith("*")) {
      return (
        <div className="line section" key={index}>
          {line}
        </div>
      );
    }

    const match = line.match(/^(\d+):(.*)$/);
    if (!match) return <div className="line" key={index}>{line}</div>;

    if (/^\d+$/.test(match[2])) {
      return (
        <div className="line" key={index}>
          <span className="num">{match[1]}</span>:<span className="num">{match[2]}</span>
        </div>
      );
    }

    if (match[2].startsWith('"')) {
      return (
        <div className="line" key={index}>
          <span className="num">{match[1]}</span>:<span className="string">{match[2]}</span>
        </div>
      );
    }

    const operation = match[2].match(/^(\S+)(.*)$/);
    return (
      <div className="line" key={index}>
        <span className="num">{match[1]}</span>:<span className="op">{operation[1]}</span>
        {paint(operation[2])}
      </div>
    );
  });
}

export default function ProgramModal({ projectName, build, onBuildError, shortcutTarget }) {
  const open = useSignal(false);
  const text = useSignal("");
  const copied = useSignal(false);
  const emulating = useSignal(false);

  function show(run = false) {
    try {
      text.value = build();
    } catch (error) {
      onBuildError?.(error);
      return;
    }
    copied.value = false;
    open.value = !run;
    emulating.value = run;
  }

  useEffect(() => {
    const target = shortcutTarget?.current;
    if (!target) return;

    function handleShortcut(event) {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)
        || event.altKey || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      if (!event.repeat && !open.value && !emulating.value) show(true);
    }

    target.addEventListener("keydown", handleShortcut);
    return () => target.removeEventListener("keydown", handleShortcut);
  }, [shortcutTarget, build, onBuildError]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text.value);
      copied.value = true;
    } catch {}
  }

  async function save() {
    const filename = projectFilename(projectName, "txt");
    const file = new Blob([text.value], { type: "text/plain;charset=utf-8" });

    try {
      if (typeof window.showSaveFilePicker === "function") {
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{ description: "Текстовый файл", accept: { "text/plain": [".txt"] } }],
        });
        const stream = await handle.createWritable();
        await stream.write(file);
        await stream.close();
        return;
      }

      downloadFile(file, filename);
    } catch (error) {
      if (error.name === "AbortError") return;
      notify({ title: "Не удалось сохранить программу", tone: "error", duration: 5000 });
    }
  }

  return (
    <>
      <ToolbarButton icon="code" label="Собрать программу" onClick={() => show()}>
        {shortcutTarget && <span className="toolbar-shortcut" title="Запустить эмулятор">(Ctrl+Enter)</span>}
      </ToolbarButton>
      {open.value && !emulating.value && (
        <Modal title="Программа" onClose={() => (open.value = false)}>
          <div className="program-preview">
            <div className="code">{highlight(text.value)}</div>
            <div className="program-actions">
              <button type="button" onClick={copy}>
                {copied.value ? "Скопировано" : "Скопировать"}
              </button>
              <button type="button" onClick={save}>Сохранить</button>
              <button type="button" onClick={() => (emulating.value = true)}>Запустить эмулятор</button>
            </div>
          </div>
        </Modal>
      )}
      {emulating.value && (
        <EmulatorModal program={text.value} onClose={() => (emulating.value = false)} />
      )}
    </>
  );
}
