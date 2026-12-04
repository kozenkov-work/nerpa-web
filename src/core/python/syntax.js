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
  let tree = parser.parse(source);
  const updates = new Map();
  const candidates = [...source.matchAll(/^[ \t]*([_\p{ID_Start}][_\p{ID_Continue}]*)[ \t]*(\+\+|--)(?=[ \t]*(?:#|\r?$))/gmu)];
  if (candidates.length) {
    // Replace only the operators so the parser keeps the original source offsets.
    const protectedRanges = [];
    tree.iterate({
      enter(node) {
        if (["String", "FormatString", "Comment"].includes(node.name)) {
          protectedRanges.push([node.from, node.to]);
          return false;
        }
      },
    });
    const chunks = [];
    let cursor = 0;
    for (const match of candidates) {
      const operator = match.index + match[0].length - 2;
      if (protectedRanges.some(([from, to]) => from <= operator && operator < to)) continue;
      const nameEnd = match.index + match[0].indexOf(match[1]) + match[1].length;
      updates.set(nameEnd, { operator: match[2], end: operator + 2 });
      chunks.push(source.slice(cursor, operator), "  ");
      cursor = operator + 2;
    }
    if (updates.size) tree = parser.parse(chunks.join("") + source.slice(cursor));
  }

  function read(node) {
    const children = [];
    for (let child = node.firstChild; child; child = child.nextSibling) {
      children.push(read(child));
    }
    const result = { kind: node.name, from: node.from, to: node.to, error: node.type.isError, children };
    const [target] = children;
    if (node.name === "ExpressionStatement" && target?.kind === "VariableName" && target.to === node.to) {
      const update = updates.get(target.to);
      if (update) {
        updates.delete(target.to);
        return { ...result, kind: "PostfixUpdate", to: update.end, operator: update.operator };
      }
    }
    return result;
  }
  const program = read(tree.topNode);
  for (const { end } of updates.values()) {
    program.children.push({ from: end - 2, to: end, error: true, children: [] });
  }
  return program;
}

export function highlightPython(source) {
  const ranges = [];
  highlightTree(parser.parse(source), pythonHighlighter, (from, to, className) => {
    ranges.push({ from, to, className });
  });
  return ranges;
}
