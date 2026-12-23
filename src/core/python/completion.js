import { annotations, builtins, constants } from "./builtins.js";
import { readPythonSyntax } from "./syntax.js";

const keywords = [
  "and", "def", "elif", "else", "False", "from", "global", "if", "import",
  "None", "not", "or", "pass", "return", "True", "while",
];
const defaults = new Map([
  ["list", "тип"],
  ...[...builtins.keys()].map((name) => [name, "функция"]),
  ...[...constants.keys()].map((name) => [name, "константа"]),
  ...[...annotations.keys()].map((name) => [name, "тип"]),
  ...keywords.map((name) => [name, "ключевое слово"]),
]);

function insideText(node, offset) {
  if (offset <= node.from || offset > node.to) return false;
  if (node.kind === "Comment") return true;
  if (node.kind === "String") {
    return offset < node.to || node.children.some((child) => child.error && child.to === offset);
  }
  if (node.kind === "FormatString") {
    const replacement = node.children.find((child) =>
      child.kind === "FormatReplacement" && child.from < offset && offset < child.to);
    return replacement ? insideText(replacement, offset) : offset < node.to;
  }
  return node.children.some((child) => insideText(child, offset));
}

export function completePython(source, offset, explicit = false) {
  const prefix = source.slice(0, offset).match(/[_\p{ID_Continue}]+$/u)?.[0] ?? "";
  const from = offset - prefix.length;
  if ((!prefix && !explicit) || (prefix && !/^[_\p{ID_Start}]/u.test(prefix))) return null;
  if (source[from - 1] === ".") return null;
  const suffix = source.slice(offset).match(/^[_\p{ID_Continue}]*/u)[0];
  const to = offset + suffix.length;

  const program = readPythonSyntax(source);
  if (insideText(program, offset)) return null;

  const names = new Map(defaults);
  const add = (node, kind) => {
    const name = source.slice(node.from, node.to);
    if (/^[_\p{ID_Start}][_\p{ID_Continue}]*$/u.test(name)) names.set(name, kind);
  };

  function collectVariables(node, before) {
    if (node.kind === "FunctionDefinition") return;
    if (node.kind === "AssignStatement") {
      const target = node.children[0];
      if (target?.kind === "VariableName" && node.to <= before) add(target, "переменная");
      return;
    }
    node.children.forEach((child) => collectVariables(child, before));
  }

  const currentFunction = program.children.find((node) =>
    node.kind === "FunctionDefinition" && node.from <= offset && offset <= node.to);
  for (const node of program.children) {
    if (node.kind === "FunctionDefinition") {
      const name = node.children.find((child) => child.kind === "VariableName");
      if (name) add(name, "функция");
    } else {
      collectVariables(node, currentFunction ? source.length : from);
    }
  }

  if (currentFunction) {
    const parameters = currentFunction.children.find((child) => child.kind === "ParamList");
    for (const parameter of parameters?.children ?? []) {
      if (parameter.kind === "VariableName" && parameter.to < from) add(parameter, "параметр");
    }
    const body = currentFunction.children.find((child) => child.kind === "Body");
    if (body && body.from <= offset) collectVariables(body, from);
  }

  const options = [...names]
    .filter(([name]) => name.startsWith(prefix) && (explicit || name !== prefix + suffix))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, kind]) => ({ name, kind }));

  return options.length ? { from, to, offset, options } : null;
}
