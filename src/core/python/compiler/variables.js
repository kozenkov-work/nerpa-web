import { createArrayCompiler } from "./arrays.js";
import { builtins, constants } from "../builtins.js";
import { parts } from "./nodes.js";
import { arithmetic, emitArithmetic } from "./operators.js";

export function createVariableCompiler(context, expression) {
  const { allocateSlot, functions, globals, raw, fail, requireType, typeOf, emit, literal } = context;
  const { indexed } = createArrayCompiler(context, expression);

  function allocate(bindings, name, type) {
    const slot = allocateSlot(type);
    bindings.set(name, { type, slot });
    return slot;
  }

  function assignment(node) {
    const [target, ...tail] = parts(node);
    const annotation = tail[0]?.kind === "TypeDef" ? tail.shift() : null;
    const [operator, value, extra] = tail;
    if (operator?.kind !== "AssignOp" || raw(operator) !== "=" || !value || extra) {
      fail(node, "Ожидалось присваивание одной переменной со значением");
    }
    if (target.kind === "MemberExpression" && !annotation) return { target, value };
    if (target.kind !== "VariableName") fail(target, "Укажите имя переменной или элемент списка");
    const name = raw(target);
    if (constants.has(name) || builtins.has(name) || functions.has(name)) fail(target, `Имя «${name}» уже занято`);
    return { target, name, annotation, value };
  }

  function assign(node, scope, topLevel = false) {
    const { target, name, annotation, value } = assignment(node);
    if (target.kind === "MemberExpression") {
      if (topLevel) fail(target, "Изменять элементы списка можно только внутри функции");
      const item = context.deferTarget(() => indexed(target, scope));
      const actual = expression(value, scope, item.element);
      requireType(value, actual, item.element);
      const slot = allocateSlot(actual);
      emit("SET", slot);
      item.load();
      emit("GET", slot);
      item.write();
      return;
    }
    const isGlobal = topLevel || scope.globalNames.has(name);
    const bindings = isGlobal ? globals : scope.locals;
    const existing = bindings.get(name);
    if (topLevel) {
      if (existing) fail(target, `Глобальная переменная «${name}» уже объявлена`);
      function requireLiteral(item) {
        if (item.kind === "ArrayExpression") {
          parts(item).slice(1, -1).forEach(requireLiteral);
          return;
        }
        const [sign, operand] = parts(item);
        const signedNumber = item.kind === "UnaryExpression" && operand?.kind === "Number"
          && (raw(sign) === "+" || raw(sign) === "-");
        if (!signedNumber && !["Number", "Boolean", "String", "None"].includes(item.kind)) {
          fail(item, "Начальное значение глобальной переменной должно быть литералом");
        }
      }
      requireLiteral(value);
    } else if (isGlobal && annotation) {
      fail(annotation, "Тип глобальной переменной задаётся при её объявлении");
    }
    const expected = annotation ? typeOf(annotation) : existing?.type;
    const type = expression(value, scope, expected);
    const declared = expected ?? type;
    if (existing) requireType(target, declared, existing.type);
    requireType(value, type, declared);
    emit("SET", existing?.slot ?? allocate(bindings, name, declared));
    if (!isGlobal) scope.initialized.add(name);
  }

  function update(node, scope) {
    const [target, operator, value, extra] = parts(node);
    const postfix = node.kind === "PostfixUpdate";
    const op = postfix ? node.operator[0] : operator && raw(operator).slice(0, -1);
    if (!arithmetic.has(op) || (!postfix && (!value || extra))) {
      fail(node, "Поддерживаются +=, -=, *=, /=, //=, %=, ++ и --");
    }
    if (target?.kind === "MemberExpression") {
      const item = indexed(target, scope, true);
      const type = item.read();
      requireType(value, expression(value, scope, type), type);
      emitArithmetic(operator ?? target, op, type, context);
      item.write();
      return;
    }
    if (target?.kind !== "VariableName") fail(node, "Ожидалось имя переменной или элемент списка");
    const name = raw(target);
    if (globals.has(name) && !scope.globalNames.has(name) && !scope.initialized.has(name)) {
      fail(target, `Для изменения глобальной переменной укажите global ${name}`);
    }
    const variable = scope.globalNames.has(name) ? globals.get(name)
      : scope.initialized.has(name) ? scope.locals.get(name) : undefined;
    if (!variable) fail(target, `Переменная «${name}» не инициализирована для записи`);
    const type = variable.type;
    if (postfix) requireType(target, type, "number");
    emit("GET", variable.slot);
    if (postfix) literal(type, 1);
    else requireType(value, expression(value, scope, type), type);
    emitArithmetic(operator ?? target, op, type, context);
    emit("SET", variable.slot);
  }

  return { assign, update };
}
