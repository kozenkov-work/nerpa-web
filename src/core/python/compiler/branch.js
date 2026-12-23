import { ref } from "./emitter.js";
import { parts } from "./nodes.js";

export function compileBranch(node, scope, context, expression, body) {
  const { label, requireType, emit, mark, fail } = context;
  const nodes = parts(node);
  const end = label();
  const continuing = [];
  let hasElse = false;
  for (let index = 0; index < nodes.length;) {
    const keyword = nodes[index++];
    const nested = { ...scope, initialized: new Set(scope.initialized) };
    if (keyword.kind === "else") {
      hasElse = true;
      if (!body(nodes[index++], nested)) continuing.push(nested.initialized);
      break;
    }
    const condition = nodes[index++];
    const branchBody = nodes[index++];
    if (branchBody?.kind !== "Body") fail(keyword, "Ожидались условие и тело ветки");
    const next = label();
    requireType(condition, expression(condition, scope), "boolean");
    emit("JMPF", ref(next));
    if (!body(branchBody, nested)) {
      continuing.push(nested.initialized);
      if (index < nodes.length) emit("JMP", ref(end));
    }
    mark(next);
  }
  mark(end);
  if (!hasElse) continuing.push(scope.initialized);
  if (!continuing.length) return true;
  scope.initialized = new Set([...continuing[0]].filter((name) => continuing.every((names) => names.has(name))));
  return false;
}
