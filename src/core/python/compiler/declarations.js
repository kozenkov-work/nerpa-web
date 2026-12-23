import { builtins, constants } from "../builtins.js";
import { parts } from "./nodes.js";

export function readDeclarations(program, { raw, fail, typeOf, functions, label }) {
  function readNerpaImport(node) {
    const statement = raw(node).split("#", 1)[0].trim();
    const names = /^from\s+nerpa\s+import\s+([\w, \t]+)$/.exec(statement)?.[1];
    if (!names) fail(node, "Поддерживается импорт в форме from nerpa import имя");
    for (const item of names.split(",")) {
      const name = item.trim();
      // Old projects can keep the import line after updating their annotations.
      if (name === "number" || name === "string" || builtins.has(name) || constants.has(name)) continue;
      fail(node, `Имя «${name}» недоступно для импорта из nerpa`);
    }
  }

  function declareFunction(node) {
    if (node.kind !== "FunctionDefinition") {
      fail(node, "На верхнем уровне допустимы только объявления функций и глобальных переменных");
    }
    const [def, nameNode, paramsNode, ...tail] = parts(node);
    if (def?.kind !== "def" || nameNode?.kind !== "VariableName" || paramsNode?.kind !== "ParamList") {
      fail(node, "Ожидалось обычное объявление функции def");
    }
    const name = raw(nameNode);
    if (functions.has(name) || builtins.has(name) || constants.has(name)) {
      fail(nameNode, `Имя «${name}» уже занято`);
    }
    const body = tail.pop();
    if (body?.kind !== "Body" || tail.length > 1 || (tail.length && tail[0].kind !== "TypeDef")) {
      fail(node, "Ожидалось тело функции");
    }
    const result = tail.length ? typeOf(tail[0]) : "void";
    const params = [];
    const names = new Set();
    const nodes = parts(paramsNode);
    for (let index = 0; index < nodes.length; index += 2) {
      const parameter = nodes[index];
      const annotation = nodes[index + 1];
      if (parameter.kind !== "VariableName" || annotation?.kind !== "TypeDef") {
        fail(parameter, "Укажите тип параметра. Поддерживаются простые позиционные параметры");
      }
      const paramName = raw(parameter);
      if (names.has(paramName) || constants.has(paramName) || builtins.has(paramName)) {
        fail(parameter, `Имя параметра «${paramName}» уже занято`);
      }
      names.add(paramName);
      params.push({ name: paramName, type: typeOf(annotation) });
    }
    if ((name === "setup" || name === "loop") && (params.length || result !== "void")) {
      fail(node, `${name}() должна быть без параметров и возвращать None`);
    }
    functions.set(name, { name, body, result, params, label: label(), calls: new Map() });
  }

  const declarations = [];
  for (const node of parts(program)) {
    if (node.kind === "AssignStatement") declarations.push(node);
    else if (node.kind === "ImportStatement") readNerpaImport(node);
    else declareFunction(node);
  }
  if (!functions.has("setup")) {
    functions.set("setup", { name: "setup", result: "void", params: [], label: label(), calls: new Map() });
  }
  if (!functions.has("loop")) fail(program, "Объявите функцию loop()");

  return declarations;
}

export function rejectRecursion(fn, fail, visiting, visited) {
  if (visited.has(fn)) return;
  visiting.add(fn);
  for (const [called, node] of fn.calls) {
    if (visiting.has(called)) fail(node, "Рекурсивные вызовы пока не поддерживаются");
    rejectRecursion(called, fail, visiting, visited);
  }
  visiting.delete(fn);
  visited.add(fn);
}
