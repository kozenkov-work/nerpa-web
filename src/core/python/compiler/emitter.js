import { vmTypes } from "../../consts/valueTypes.js";

export const ref = (label) => ({ label });

export function createEmitter(source) {
  const lines = [];
  const variables = [];
  const strings = [];
  const entries = {};
  const aliases = Object.create(null);
  let labelCount = 0;
  let lineCount = 0;
  let pendingLabels = [];

  const label = () => `label-${labelCount++}`;

  const mark = (label) => pendingLabels.push(label);
  const raw = (node) => source.slice(node.from, node.to);

  function fail(node, message) {
    const before = source.slice(0, node.from);
    const line = before.split("\n").length;
    const column = node.from - before.lastIndexOf("\n");
    throw Object.assign(new Error(`${line}:${column} ${message}`), { line, column, offset: node.from });
  }

  function validateSyntax(node) {
    if (node.error) fail(node, "Синтаксическая ошибка");
    for (const child of node.children) validateSyntax(child);
  }

  const nextLineId = () => `line-${lineCount++}`;

  function emit(instruction, ...args) {
    const id = nextLineId();
    for (const alias of pendingLabels) aliases[alias] = id;
    pendingLabels = [];
    lines.push({ id, instruction, args });
    return args;
  }

  function literal(type, value) {
    emit("CONST", vmTypes[type], value);
    return type;
  }

  // Resolve the target's type now, but evaluate its receiver and index after the RHS.
  function deferTarget(compile) {
    const start = lines.length;
    const previous = pendingLabels;
    pendingLabels = [];
    const target = compile();
    const code = lines.splice(start);
    const trailing = pendingLabels;
    pendingLabels = previous;
    return {
      element: target.element,
      load() {
        for (const alias of pendingLabels) aliases[alias] = code[0].id;
        pendingLabels = trailing;
        for (const line of code) lines.push(line);
      },
      write: target.write,
    };
  }

  return {
    lines, variables, strings, entries, aliases, raw, fail, validateSyntax, emit, literal, label, mark, deferTarget,
    get hasPendingLabels() { return pendingLabels.length > 0; },
  };
}
