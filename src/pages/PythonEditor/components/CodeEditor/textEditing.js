import { highlightPython } from "@/core/python/syntax.js";

export const indent = "    ";

function lineStartAt(value, offset) {
  return offset === 0 ? 0 : value.lastIndexOf("\n", offset - 1) + 1;
}

export function replaceText(field, start, end, text) {
  field.setSelectionRange(start, end);
  // Keep the browser's undo history for editor commands where supported.
  const applied = text ? document.execCommand("insertText", false, text) : document.execCommand("delete");
  if (!applied) field.setRangeText(text, start, end, "end");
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
  replaceText(field, start, end, replacement);
  field.setSelectionRange(nextStart, nextEnd, selectionDirection);
  return true;
}

export function editIndentation(event, source, ranges) {
  if (event.key !== "Tab" && event.key !== "Enter") return false;
  const field = event.currentTarget;
  const { value, selectionStart, selectionEnd } = field;
  if (event.key === "Tab" && (event.shiftKey || selectionStart !== selectionEnd)) {
    if (!changeIndentation(field, event.shiftKey)) return false;
  } else {
    if (event.shiftKey) return false;
    let insertion = indent;
    if (event.key === "Enter") {
      const lineStart = lineStartAt(value, selectionStart);
      const prefix = value.slice(lineStart, selectionStart);
      const indentation = prefix.match(/^[ \t]*/)[0];
      const highlights = value === source ? ranges : highlightPython(value);
      const comment = highlights.find(({ from, className }) =>
        from >= lineStart && from < selectionStart && className === "tok-comment");
      const code = prefix.slice(0, comment ? comment.from - lineStart : prefix.length).trimEnd();
      const colon = lineStart + code.length - 1;
      const inString = code.endsWith(":") && highlights.some(({ from, to, className }) =>
        from <= colon && colon < to && className === "tok-string");
      insertion = "\n" + indentation + (code.endsWith(":") && !inString ? indent : "");
    }
    replaceText(field, selectionStart, selectionEnd, insertion);
  }
  event.preventDefault();
  return true;
}
