import mathOps from "../../consts/mathOps.js";
import { constants } from "../builtins.js";
import { createCallCompiler } from "./calls.js";
import { createArrayCompiler } from "./arrays.js";
import { parts } from "./nodes.js";
import { compileBinary } from "./operators.js";
import { createStringCompiler } from "./strings.js";

export function createExpressionCompiler(source, context) {
  const { raw, fail, literal, globals, emit, requireType } = context;
  const arrays = createArrayCompiler(context, expression);
  const call = createCallCompiler(context, expression, arrays);
  const { stringValue, stringLiteral, formattedString } = createStringCompiler(source, context, expression);

  function numericLiteral(node, sign = 1) {
    const token = raw(node).replaceAll("_", "");
    const type = /^0[xob]/i.test(token) || !/[.e]/i.test(token) ? "int" : "float";
    const value = sign * Number(token);
    if (!Number.isFinite(value)) fail(node, "Ожидалось конечное число");
    if (type === "int" && (value < -0x80000000 || value > 0x7FFFFFFF)) {
      fail(node, "Целая константа вне диапазона int32");
    }
    if (type === "float" && !Number.isFinite(Math.fround(value))) {
      fail(node, "Вещественная константа вне диапазона float32");
    }
    return literal(type, value);
  }

  function expression(node, scope, expected) {
    const type = compileValue(node, scope, expected);
    if (expected === "float" && type === "int") {
      emit("OP", mathOps.int.toFloat);
      return "float";
    }
    return type;
  }

  function compileValue(node, scope, expected) {
    switch (node.kind) {
      case "ArrayExpression":
        return arrays.listLiteral(node, scope, expected);
      case "MemberExpression":
        return arrays.indexed(node, scope).read();
      case "Number":
        return numericLiteral(node);
      case "Boolean":
        return literal("boolean", raw(node) === "True" ? 1 : 0);
      case "String":
        return stringLiteral(stringValue(node));
      case "FormatString":
        return formattedString(node, scope);
      case "None":
        return literal("void", 0);
      case "VariableName": {
        const name = raw(node);
        if (constants.has(name)) return literal("int", constants.get(name));
        const variable = scope.initialized.has(name) ? scope.locals.get(name)
          : scope.localNames.has(name) ? undefined : globals.get(name);
        if (!variable) fail(node, `Переменная «${name}» не инициализирована`);
        emit("GET", variable.slot);
        return variable.type;
      }
      case "ParenthesizedExpression": {
        const [inner, extra] = parts(node);
        if (!inner || extra) fail(node, "Ожидалось выражение в скобках");
        return expression(inner, scope, expected);
      }
      case "UnaryExpression": {
        const [operator, operand] = parts(node);
        const op = raw(operator);
        if (op === "not") {
          requireType(operand, expression(operand, scope), "boolean");
          emit("OP", mathOps.not);
          return "boolean";
        }
        if (op !== "+" && op !== "-") fail(operator, "Неподдерживаемый унарный оператор");
        if (operand.kind === "Number") return numericLiteral(operand, op === "-" ? -1 : 1);
        const type = expression(operand, scope);
        requireType(operand, type, "number");
        if (op === "-") emit("OP", mathOps[type].neg);
        return type;
      }
      case "BinaryExpression":
        return compileBinary(node, scope, context, expression);
      case "CallExpression":
        return call(node, scope);
      default:
        fail(node, `Выражение пока не поддерживается: ${raw(node).split("\n")[0]}`);
    }
  }

  return expression;
}
