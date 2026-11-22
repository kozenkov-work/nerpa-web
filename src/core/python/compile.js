import hostCalls from "../consts/hostCalls.js";
import mathOps from "../consts/mathOps.js";
import { valueTypes } from "../consts/valueTypes.js";
import { serializeProgram } from "../serializeProgram.js";
import { readPythonSyntax } from "./syntax.js";

const annotations = new Map([
  ["int", "number"], ["float", "number"], ["bool", "boolean"], ["str", "string"], ["None", "void"],
]);

const builtins = new Map([
  ["debug_print", { params: ["string"], result: "void" }],
  ["pin_mode", { params: ["number", "number"], result: "void" }],
  ["digital_write", { params: ["number", "boolean"], result: "void" }],
  ["digital_read", { params: ["number"], result: "boolean" }],
  ["analog_write", { params: ["number", "number"], result: "void" }],
  ["analog_read", { params: ["number"], result: "number" }],
  ["number_to_string", { params: ["number"], result: "string" }],
]);

const constants = new Map([["INPUT", 0], ["OUTPUT", 1], ["INPUT_PULLUP", 2], ["INPUT_PULLDOWN", 3]]);
const arithmetic = new Map([["+", mathOps.add], ["-", mathOps.sub], ["*", mathOps.mul], ["/", mathOps.div]]);
const comparisons = new Map([
  ["==", ["EQ"]], ["!=", ["EQ", "not"]], ["<", ["LT"]], [">", ["GT"]],
  ["<=", ["GT", "not"]], [">=", ["LT", "not"]],
]);
const punctuation = new Set(["(", ")", ",", ":", "->", "Comment"]);

function parts(node) {
  return node.children.filter((child) => !punctuation.has(child.kind));
}

export function compilePython(source) {
  const program = readPythonSyntax(source);
  const functions = new Map();
  const lines = [];
  const variables = [];
  const strings = [];
  const entries = {};
  const aliases = Object.create(null);
  let labelCount = 0;
  let pendingLabels = [];

  const label = () => `label-${labelCount++}`;
  const ref = (label) => ({ label });
  const mark = (label) => pendingLabels.push(label);
  const raw = (node) => source.slice(node.from, node.to);

  function fail(node, message) {
    const before = source.slice(0, node.from);
    const line = before.split("\n").length;
    const column = node.from - before.lastIndexOf("\n");
    throw new Error(`Строка ${line}, столбец ${column}. ${message}`);
  }

  function validateSyntax(node) {
    if (node.error) fail(node, "Синтаксическая ошибка");
    for (const child of node.children) validateSyntax(child);
  }

  function emit(instruction, ...args) {
    const id = `line-${lines.length}`;
    for (const alias of pendingLabels) aliases[alias] = id;
    pendingLabels = [];
    lines.push({ id, instruction, args });
  }

  function literal(type, value) {
    emit("CONST", valueTypes[type], value);
    return type;
  }

  function typeOf(node, allowVoid = false) {
    const [typeNode, extra] = parts(node);
    const type = typeNode && !extra ? annotations.get(raw(typeNode)) : undefined;
    if (!type || (type === "void" && !allowVoid)) {
      fail(node, "Допустимые типы — int, float, bool, str и None для результата");
    }
    return type;
  }

  function requireType(node, actual, expected) {
    if (actual !== expected) {
      const names = { number: "число", boolean: "bool", string: "str", void: "None" };
      fail(node, `Ожидалось ${names[expected]}, получено ${names[actual]}`);
    }
  }

  function declareFunction(node) {
    if (node.kind === "ImportStatement") fail(node, "Импорты пока не поддерживаются");
    if (node.kind !== "FunctionDefinition") {
      fail(node, "На верхнем уровне допустимы только объявления функций");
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
    const result = tail.length ? typeOf(tail[0], true) : "void";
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

  function stringValue(node) {
    const token = raw(node);
    const quote = token[0];
    if ((quote !== '"' && quote !== "'") || token.startsWith(quote.repeat(3))) {
      fail(node, "Поддерживаются обычные строки в одинарных или двойных кавычках");
    }
    return token.slice(1, -1).replace(/\\([\s\S])/g, (_, escape) => {
      if (escape === "n") return "\n";
      if (escape === '"' || escape === "'" || escape === "\\") return escape;
      fail(node, "Неподдерживаемая escape-последовательность в строке");
    });
  }

  function call(node, scope) {
    const [callee, argsNode] = parts(node);
    if (callee?.kind !== "VariableName" || argsNode?.kind !== "ArgList") {
      fail(node, "Поддерживаются вызовы функций по имени");
    }
    const name = raw(callee);
    if (scope.locals.has(name)) fail(callee, `«${name}» — переменная`);
    const builtin = builtins.get(name);
    const fn = functions.get(name);
    if (!builtin && !fn) fail(callee, `Функция «${name}» не объявлена`);
    if (name === "setup" || name === "loop") fail(callee, "Эту функцию запускает сама Нерпа");
    const args = parts(argsNode);
    const paramTypes = builtin?.params ?? fn.params.map(({ type }) => type);
    if (args.length !== paramTypes.length) {
      fail(node, `Функция «${name}» ожидает аргументов: ${paramTypes.length}`);
    }
    args.forEach((arg, index) => requireType(arg, expression(arg, scope), paramTypes[index]));
    if (fn) {
      scope.fn.calls.set(fn, callee);
      emit("CALL", ref(fn.label));
      return fn.result;
    }
    if (name === "number_to_string") {
      emit("MATH", mathOps.numberToString);
    } else {
      emit("HOST", hostCalls[name]);
      if (builtin.result === "void") {
        emit("POP");
        emit("CONST", 3, 0);
      }
    }
    return builtin.result;
  }

  function binary(node, scope) {
    const [left, operator, right, extra] = parts(node);
    if (!right || extra) fail(node, "Неподдерживаемое выражение");
    const op = raw(operator);
    const type = expression(left, scope);
    if (op === "and" || op === "or") {
      requireType(left, type, "boolean");
      const end = label();
      emit("DUP");
      if (op === "or") emit("MATH", mathOps.not);
      emit("JMPF", ref(end));
      emit("POP");
      requireType(right, expression(right, scope), "boolean");
      mark(end);
      return "boolean";
    }
    const rightType = expression(right, scope);
    if (op === "+" && type === "string") {
      requireType(right, rightType, "string");
      emit("MATH", mathOps.addString);
      return "string";
    }
    if (arithmetic.has(op)) {
      requireType(left, type, "number");
      requireType(right, rightType, "number");
      emit("MATH", arithmetic.get(op));
      return "number";
    }
    if (comparisons.has(op)) {
      if (left.kind === "BinaryExpression" && comparisons.has(raw(parts(left)[1]))) {
        fail(node, "Цепочки сравнений пока не поддерживаются");
      }
      if (op !== "==" && op !== "!=") requireType(left, type, "number");
      if (type === "void") fail(left, "Нельзя сравнивать None");
      requireType(right, rightType, type);
      const [instruction, negate] = comparisons.get(op);
      emit(instruction);
      if (negate) emit("MATH", mathOps.not);
      return "boolean";
    }
    fail(operator, `Оператор «${op}» пока не поддерживается`);
  }

  function expression(node, scope) {
    switch (node.kind) {
      case "Number": {
        const value = Number(raw(node).replaceAll("_", ""));
        if (!Number.isFinite(value)) fail(node, "Ожидалось конечное вещественное число");
        return literal("number", value);
      }
      case "Boolean":
        return literal("boolean", raw(node) === "True" ? 1 : 0);
      case "String":
        return literal("string", strings.push(stringValue(node)) - 1);
      case "None":
        emit("CONST", 3, 0);
        return "void";
      case "VariableName": {
        const name = raw(node);
        if (constants.has(name)) return literal("number", constants.get(name));
        if (!scope.initialized.has(name)) fail(node, `Переменная «${name}» не инициализирована`);
        const local = scope.locals.get(name);
        emit("GET", local.slot);
        return local.type;
      }
      case "ParenthesizedExpression": {
        const [inner, extra] = parts(node);
        if (!inner || extra) fail(node, "Ожидалось выражение в скобках");
        return expression(inner, scope);
      }
      case "UnaryExpression": {
        const [operator, operand] = parts(node);
        const op = raw(operator);
        if (op === "not") {
          requireType(operand, expression(operand, scope), "boolean");
          emit("MATH", mathOps.not);
          return "boolean";
        }
        if (op !== "+" && op !== "-") fail(operator, "Неподдерживаемый унарный оператор");
        if (op === "-") literal("number", 0);
        requireType(operand, expression(operand, scope), "number");
        if (op === "-") emit("MATH", mathOps.sub);
        return "number";
      }
      case "BinaryExpression":
        return binary(node, scope);
      case "CallExpression":
        return call(node, scope);
      default:
        fail(node, `Выражение пока не поддерживается: ${raw(node).split("\n")[0]}`);
    }
  }

  function allocate(scope, name, type) {
    const slot = variables.push(valueTypes[type]) - 1;
    scope.locals.set(name, { type, slot });
    return slot;
  }

  function assign(node, scope) {
    const [target, ...tail] = parts(node);
    const annotation = tail[0]?.kind === "TypeDef" ? tail.shift() : null;
    const [operator, value, extra] = tail;
    if (target?.kind !== "VariableName" || operator?.kind !== "AssignOp" || raw(operator) !== "=" || !value || extra) {
      fail(node, "Ожидалось присваивание одной переменной со значением");
    }
    const name = raw(target);
    if (constants.has(name) || builtins.has(name) || functions.has(name)) fail(target, `Имя «${name}» уже занято`);
    const type = expression(value, scope);
    if (type === "void") fail(value, "Переменной нужно присвоить значение");
    const existing = scope.locals.get(name);
    const declared = annotation ? typeOf(annotation) : type;
    requireType(value, type, declared);
    if (existing) requireType(target, declared, existing.type);
    emit("SET", existing?.slot ?? allocate(scope, name, declared));
    scope.initialized.add(name);
  }

  function branch(node, scope) {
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

  function statement(node, scope) {
    switch (node.kind) {
      case "PassStatement":
        break;
      case "ImportStatement":
        fail(node, "Импорты пока не поддерживаются");
        break;
      case "AssignStatement":
        assign(node, scope);
        break;
      case "ExpressionStatement": {
        const [value, extra] = parts(node);
        if (value?.kind !== "CallExpression" || extra) fail(node, "Здесь ожидается вызов функции");
        expression(value, scope);
        emit("POP");
        break;
      }
      case "ReturnStatement": {
        const [, value, extra] = parts(node);
        if (extra) fail(node, "Функция может вернуть только одно значение");
        const type = value ? expression(value, scope) : "void";
        requireType(node, type, scope.fn.result);
        if (!value) emit("CONST", 3, 0);
        emit("RET");
        return true;
      }
      case "IfStatement":
        return branch(node, scope);
      case "WhileStatement": {
        const [, condition, loopBody, extra] = parts(node);
        if (extra) fail(extra, "while с else пока не поддерживается");
        const start = label();
        const end = label();
        mark(start);
        requireType(condition, expression(condition, scope), "boolean");
        emit("JMPF", ref(end));
        if (!body(loopBody, { ...scope, initialized: new Set(scope.initialized) })) emit("JMP", ref(start));
        mark(end);
        break;
      }
      default:
        fail(node, `Конструкция пока не поддерживается: ${raw(node).split("\n")[0]}`);
    }
    return false;
  }

  function body(node, scope) {
    let returned = false;
    for (const child of parts(node)) {
      if (returned) fail(child, "Эта строка недостижима после return");
      returned = statement(child, scope);
    }
    return returned;
  }

  function rejectRecursion(fn, visiting, visited) {
    if (visited.has(fn)) return;
    visiting.add(fn);
    for (const [called, node] of fn.calls) {
      if (visiting.has(called)) fail(node, "Рекурсивные вызовы пока не поддерживаются");
      rejectRecursion(called, visiting, visited);
    }
    visiting.delete(fn);
    visited.add(fn);
  }

  validateSyntax(program);
  for (const node of parts(program)) declareFunction(node);
  if (!functions.has("setup")) {
    functions.set("setup", { name: "setup", result: "void", params: [], label: label(), calls: new Map() });
  }
  if (!functions.has("loop")) fail(program, "Объявите функцию loop()");

  for (const fn of functions.values()) {
    if (fn.name === "setup" || fn.name === "loop") entries[fn.name] = lines.length;
    mark(fn.label);
    const scope = { fn, locals: new Map(), initialized: new Set() };
    for (const { name, type } of [...fn.params].reverse()) {
      emit("SET", allocate(scope, name, type));
      scope.initialized.add(name);
    }
    const returned = fn.body && body(fn.body, scope);
    if (!returned && fn.result !== "void") fail(fn.body, `Функция «${fn.name}» должна вернуть значение на всех путях`);
    if (!returned || pendingLabels.length) {
      emit("CONST", 3, 0);
      emit("RET");
    }
  }
  const visited = new Set();
  for (const fn of functions.values()) rejectRecursion(fn, new Set(), visited);
  return serializeProgram({ lines, aliases, entries, variables, strings });
}
