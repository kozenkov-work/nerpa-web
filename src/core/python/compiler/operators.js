import mathOps from "../../consts/mathOps.js";
import { ref } from "./emitter.js";
import { parts } from "./nodes.js";
import { isNumeric } from "./types.js";

export const arithmetic = new Map([["+", "add"], ["-", "sub"], ["*", "mul"], ["/", "div"], ["%", "mod"], ["//", "div"]]);
function arithmeticOp(node, op, type, { requireType, fail }) {
  if (op === "+" && type === "string") return mathOps.addString;
  requireType(node, type, "number");
  if (op === "//" && type !== "int") fail(node, "Для // нужны два int");
  return mathOps[type][arithmetic.get(op)];
}
const comparisons = new Map([
  ["==", ["EQ"]], ["!=", ["EQ", "not"]], ["<", ["LT"]], [">", ["GT"]],
  ["<=", ["GT", "not"]], [">=", ["LT", "not"]],
]);

export function compileBinary(node, scope, context, expression) {
  const { raw, fail, label, emit, mark, requireType } = context;
  const [left, operator, right, extra] = parts(node);
  if (!right || extra) fail(node, "Неподдерживаемое выражение");
  const op = raw(operator);
  const type = expression(left, scope);
  if (op === "and" || op === "or") {
    requireType(left, type, "boolean");
    const end = label();
    emit("DUP");
    if (op === "or") emit("OP", mathOps.not);
    emit("JMPF", ref(end));
    emit("POP");
    requireType(right, expression(right, scope), "boolean");
    mark(end);
    return "boolean";
  }
  const rightType = expression(right, scope);
  if (arithmetic.has(op)) {
    const result = op === "/" || (isNumeric(type) && rightType === "float" && op !== "//") ? "float" : type;
    if (result === "float") {
      requireType(left, type, "number");
      requireType(right, rightType, "number");
      if (rightType === "int") emit("OP", mathOps.int.toFloat);
      if (type === "int") {
        const slot = context.allocateSlot("float");
        emit("SET", slot);
        emit("OP", mathOps.int.toFloat);
        emit("GET", slot);
      }
    } else requireType(right, rightType, type);
    emitArithmetic(operator, op, result, context);
    return result;
  }
  if (comparisons.has(op)) {
    if (left.kind === "BinaryExpression" && comparisons.has(raw(parts(left)[1]))) {
      fail(node, "Цепочки сравнений пока не поддерживаются");
    }
    if (op !== "==" && op !== "!=") {
      requireType(left, type, "number");
      requireType(right, rightType, "number");
    }
    const [instruction, negate] = comparisons.get(op);
    emit(instruction);
    if (negate) emit("OP", mathOps.not);
    return "boolean";
  }
  fail(operator, `Оператор «${op}» пока не поддерживается`);
}

// VM division truncates toward zero. Python rounds down and gives % the divisor's sign.
export function emitArithmetic(node, op, type, context) {
  const { emit, allocateSlot, literal, label, mark } = context;
  const operation = arithmeticOp(node, op, type, context);
  if (op !== "%" && op !== "//") {
    emit("OP", operation);
    return;
  }
  const divisor = allocateSlot(type);
  emit("SET", divisor);
  if (op === "//") emit("DUP");
  emit("GET", divisor);
  emit("OP", mathOps[type].mod);
  const end = label();
  const adjust = label();
  emit("DUP");
  literal(type, 0);
  emit("EQ");
  emit("JMPF", ref(adjust));
  emit("JMP", ref(end));
  mark(adjust);
  if (op === "%") emit("DUP");
  literal(type, 0);
  emit("LT");
  emit("GET", divisor);
  literal(type, 0);
  emit("LT");
  emit("EQ");
  const correction = label();
  emit("JMPF", ref(correction));
  if (op === "//") literal("int", 0);
  emit("JMP", ref(end));
  mark(correction);
  if (op === "%") {
    emit("GET", divisor);
    emit("OP", mathOps[type].add);
  } else literal("int", 1);
  mark(end);
  if (op === "//") {
    const delta = allocateSlot("int");
    emit("SET", delta);
    emit("GET", divisor);
    emit("OP", operation);
    emit("GET", delta);
    emit("OP", mathOps.int.sub);
  }
}
