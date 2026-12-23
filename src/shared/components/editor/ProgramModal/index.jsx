import { useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";

import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import ToolbarButton from "../ToolbarButton.jsx";
import EmulatorModal from "./EmulatorModal.jsx";
import { highlight } from "./highlight.jsx";
import { saveProgram } from "./saveProgram.js";
import "./style.scss";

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


  return (
    <>
      <ToolbarButton icon="code" label="Собрать программу" onClick={() => show()}>
        {shortcutTarget && <span className="toolbar-shortcut" title="Запустить эмулятор">(Ctrl+Enter)</span>}
      </ToolbarButton>
      {open.value && !emulating.value && (
        <Modal title="Программа" width={640} onClose={() => (open.value = false)}>
          <div className="program-preview">
            <div className="code">{highlight(text.value)}</div>
            <ModalActions>
              <button type="button" onClick={copy}>
                {copied.value ? "Скопировано" : "Скопировать"}
              </button>
              <button type="button" onClick={() => saveProgram(projectName, text.value)}>Сохранить</button>
              <button type="button" data-primary onClick={() => (emulating.value = true)}>Запустить эмулятор</button>
            </ModalActions>
          </div>
        </Modal>
      )}
      {emulating.value && (
        <EmulatorModal program={text.value} onClose={() => (emulating.value = false)} />
      )}
    </>
  );
}
