import { parts } from "./nodes.js";

export function functionScope(fn, { raw, fail, globals }) {
  const localNames = new Set(fn.params.map(({ name }) => name));
  const globalNames = new Set();
  function collect(node) {
    if (node.kind === "ScopeStatement") {
      const [keyword, ...names] = parts(node);
      if (raw(keyword) !== "global") fail(node, "Поддерживается только объявление global");
      for (const nameNode of names) {
        const name = raw(nameNode);
        if (!globals.has(name)) fail(nameNode, `Глобальная переменная «${name}» не объявлена`);
        if (fn.params.some((param) => param.name === name)) fail(nameNode, `«${name}» — параметр функции`);
        globalNames.add(name);
      }
    }
    if (["AssignStatement", "UpdateStatement", "PostfixUpdate"].includes(node.kind)) {
      const [target] = parts(node);
      if (target?.kind === "VariableName") localNames.add(raw(target));
    }
    if (node.kind !== "FunctionDefinition") node.children.forEach(collect);
  }
  if (fn.body) collect(fn.body);
  for (const name of globalNames) localNames.delete(name);
  return { fn, locals: new Map(), initialized: new Set(), localNames, globalNames };
}
