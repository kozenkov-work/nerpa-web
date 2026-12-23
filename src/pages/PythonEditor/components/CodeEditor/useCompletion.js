import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { completePython } from "@/core/python/completion.js";
import { indent, replaceText } from "./textEditing.js";

export function useCompletion(sourceField, updateSource) {
  const [completion, setCompletion] = useState(null);
  const [activeOption, setActiveOption] = useState(0);
  const completionList = useRef(null);

  function positionCompletion(field) {
    const list = completionList.current;
    if (!list || !completion) return;
    const style = getComputedStyle(field);
    const lineHeight = parseFloat(style.lineHeight);
    const before = field.value.slice(0, completion.offset);
    const lines = before.split("\n");
    let column = 0;
    for (const character of lines.at(-1)) {
      column += character === "\t" ? indent.length - column % indent.length : 1;
    }

    const top = parseFloat(style.paddingTop) + (lines.length - 1) * lineHeight - field.scrollTop;
    const below = field.clientHeight - top - lineHeight;
    const above = top;
    const openAbove = below < list.offsetHeight && above > below;
    const width = Math.max(0, field.clientWidth - list.offsetWidth);
    list.style.left = `clamp(0px, calc(${style.paddingLeft} + ${column}ch - ${field.scrollLeft}px), ${width}px)`;
    list.style.top = `${openAbove ? Math.max(0, top - list.offsetHeight - 3) : top + lineHeight + 3}px`;
    list.style.visibility = top + lineHeight < 0 || top >= field.clientHeight ? "hidden" : "visible";
  }

  useLayoutEffect(() => {
    positionCompletion(sourceField.current);
  }, [completion]);

  useLayoutEffect(() => {
    const list = completionList.current;
    const option = list?.children[activeOption];
    if (!option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    const bottom = option.offsetTop + option.offsetHeight;
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [completion, activeOption]);

  function openCompletion(field, explicit = false) {
    const { value, selectionStart, selectionEnd } = field;
    setActiveOption(0);
    setCompletion(selectionStart === selectionEnd ? completePython(value, selectionStart, explicit) : null);
  }

  function acceptCompletion(field, index) {
    replaceText(field, completion.from, completion.to, completion.options[index].name);
    setCompletion(null);
    updateSource(field);
  }

  function handleKey(event) {
    const field = event.currentTarget;
    if (event.ctrlKey && !event.altKey && !event.metaKey && (event.code === "Space" || event.key === " ")) {
      event.preventDefault();
      openCompletion(field, true);
      return true;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      setCompletion(null);
      return true;
    }

    if (completion && !event.shiftKey) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setCompletion(null);
        return true;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const count = completion.options.length;
        setActiveOption((index) => (index + step + count) % count);
        return true;
      }
      if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
        acceptCompletion(field, activeOption);
        return true;
      }
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", "Tab", "Enter"].includes(event.key)) {
      setCompletion(null);
    }
    return false;
  }

  return {
    completion, activeOption, completionList, positionCompletion, openCompletion, acceptCompletion, handleKey,
    closeCompletion: () => setCompletion(null),
  };
}
