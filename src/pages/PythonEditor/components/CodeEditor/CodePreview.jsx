import { useMemo } from "preact/hooks";
import { highlightPython } from "@/core/python/syntax.js";
import { indent } from "./textEditing.js";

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

export function useHighlighting(source) {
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

  return highlighting;
}

export function CodePreview({ highlighting, preview }) {
  return (
    <div className="python-editor-preview" aria-hidden="true">
      <pre ref={preview}>
        <span className="python-editor-indent-guides">{highlighting.guides}</span>{highlighting.parts}
      </pre>
    </div>
  );
}
