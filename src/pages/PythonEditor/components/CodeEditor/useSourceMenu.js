import { useState } from "preact/hooks";
import { notify } from "@/shared/components/ui/Notification";
import { contextPosition } from "../ContextMenu.jsx";
import { replaceText } from "./textEditing.js";

export function useSourceMenu(sourceField, updateSource, closeCompletion) {
  const [sourceMenu, setSourceMenu] = useState(null);
  function openSourceMenu(event) {
    const position = contextPosition(event);
    const field = position.trigger;
    field.focus({ preventScroll: true });
    const { selectionStart: start, selectionEnd: end, selectionDirection: direction, value, readOnly } = field;
    closeCompletion();
    setSourceMenu({
      ...position, start, end, direction, value, readOnly,
      canUndo: !readOnly && document.queryCommandEnabled("undo"),
      canRedo: !readOnly && document.queryCommandEnabled("redo"),
    });
  }

  async function runSourceAction(action) {
    const { trigger: field, start, end, direction, value } = sourceMenu;
    setSourceMenu(null);
    if (field !== sourceField.current || field.value !== value) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(start, end, direction);

    if (action === "selectAll") {
      field.select();
      return;
    }

    if (action === "undo" || action === "redo") {
      document.execCommand(action);
    } else {
      let text = "";
      try {
        if (action === "paste") text = await navigator.clipboard.readText();
        else await navigator.clipboard.writeText(value.slice(start, end));
      } catch {
        notify({
          title: action === "paste" ? "Не удалось прочитать буфер обмена" : "Не удалось записать в буфер обмена",
          tone: "error",
        });
        return;
      }

      if (action === "copy" || (action === "paste" && !text)) return;
      if (field !== sourceField.current || document.activeElement !== field || field.value !== value
        || field.selectionStart !== start || field.selectionEnd !== end || field.readOnly) return;
      replaceText(field, start, end, text);
    }

    if (value !== field.value) updateSource(field);
    closeCompletion();
  }

  return { sourceMenu, openSourceMenu, runSourceAction, closeSourceMenu: () => setSourceMenu(null) };
}
