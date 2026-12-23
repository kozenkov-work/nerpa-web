import hostCalls from "../../consts/hostCalls.js";
import mathOps from "../../consts/mathOps.js";
import { isList } from "./types.js";
import { functionCall } from "../../functionCall.js";
import { builtins } from "../builtins.js";
import { ref } from "./emitter.js";
import { parts } from "./nodes.js";

const conversions = new Map([["int", "toInt"], ["float", "toFloat"], ["bool", "toBool"], ["str", "toString"]]);

export function createCallCompiler(context, expression, arrays) {
  const { allocateSlot, globals, functions, raw, fail, emit, literal, label, mark, requireType } = context;

  function compileString(node, args, scope) {
    if (args.length === 1) {
      const type = expression(args[0], scope);
      requireType(args[0], type, "number");
      emit("OP", mathOps[type].toString);
      return "string";
    }
    if (args.length !== 3) {
      fail(node, "Ожидалось str(число) или str(bool, строка для True, строка для False)");
    }

    const [condition, whenTrue, whenFalse] = args;
    requireType(condition, expression(condition, scope), "boolean");
    requireType(whenTrue, expression(whenTrue, scope), "string");
    requireType(whenFalse, expression(whenFalse, scope), "string");

    const falseSlot = allocateSlot("string");
    const trueSlot = allocateSlot("string");
    emit("SET", falseSlot);
    emit("SET", trueSlot);
    const falseLabel = label();
    const end = label();
    emit("JMPF", ref(falseLabel));
    emit("GET", trueSlot);
    emit("JMP", ref(end));
    mark(falseLabel);
    emit("GET", falseSlot);
    mark(end);
    return "string";
  }

  function call(node, scope) {
    const [callee, argsNode] = parts(node);
    if (callee?.kind === "MemberExpression" && argsNode?.kind === "ArgList") {
      return arrays.append(callee, parts(argsNode), scope);
    }
    if (callee?.kind !== "VariableName" || argsNode?.kind !== "ArgList") {
      fail(node, "Поддерживаются вызовы функций по имени");
    }
    const name = raw(callee);
    if (scope.locals.has(name) || globals.has(name)) fail(callee, `«${name}» — переменная`);
    const builtin = builtins.get(name);
    const fn = functions.get(name);
    if (!builtin && !fn) fail(callee, `Функция «${name}» не объявлена`);
    if (name === "setup" || name === "loop") fail(callee, "Эту функцию запускает сама Нерпа");
    const args = parts(argsNode);
    if (name === "str" && args.length === 3) return compileString(node, args, scope);
    if (conversions.has(name) || name === "len") {
      if (args.length !== 1) fail(node, `Функция «${name}» ожидает один аргумент`);
      if (name === "len") return arrays.length(args[0], scope);
      const type = expression(args[0], scope);
      if (isList(type) || type === "void") fail(args[0], "Преобразовать можно int, float, bool или str");
      if (type !== builtin.result) emit("OP", mathOps[type][conversions.get(name)]);
      return builtin.result;
    }
    const paramTypes = builtin?.params ?? fn.params.map(({ type }) => type);
    if (args.length !== paramTypes.length) {
      fail(node, `Функция «${name}» ожидает аргументов: ${paramTypes.length}`);
    }
    if (name === "number_to_string") return compileString(node, args, scope);
    args.forEach((arg, index) => requireType(arg, expression(arg, scope, paramTypes[index]), paramTypes[index]));
    if (fn) {
      scope.fn.calls.set(fn, callee);
      for (const { instruction, arg } of functionCall(fn.label, fn.params.map(({ slot }) => slot))) {
        emit(instruction, arg);
      }
      return fn.result;
    }
    emit("HOST", hostCalls[name]);
    if (builtin.result === "void") literal("void", 0);
    return builtin.result;
  }

  return call;
}
