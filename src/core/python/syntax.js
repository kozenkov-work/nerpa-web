import { parser } from "@lezer/python";
import { highlightTree, tagHighlighter, tags } from "@lezer/highlight";

const pythonHighlighter = tagHighlighter([
  { tag: tags.keyword, class: "tok-keyword" },
  { tag: [tags.string, tags.escape], class: "tok-string" },
  { tag: [tags.number, tags.bool, tags.null], class: "tok-literal" },
  { tag: tags.comment, class: "tok-comment" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: "tok-function" },
  { tag: tags.operator, class: "tok-operator" },
]);

export function readPythonSyntax(source) {
  function read(node) {
    const children = [];
    for (let child = node.firstChild; child; child = child.nextSibling) {
      children.push(read(child));
    }
    return { kind: node.name, from: node.from, to: node.to, error: node.type.isError, children };
  }
  return read(parser.parse(source).topNode);
}

export function highlightPython(source) {
  const ranges = [];
  highlightTree(parser.parse(source), pythonHighlighter, (from, to, className) => {
    ranges.push({ from, to, className });
  });
  return ranges;
}
