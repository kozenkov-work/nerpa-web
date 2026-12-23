import { valueTypes } from "../consts/valueTypes.js";

export function checkBlockValues({ graphs }) {
  const errors = [];
  for (const { nodes, diagnostic } of graphs.values()) {
    for (const [id, { block }] of nodes) {
      if (block.type === "operations-convert" && !Object.hasOwn(valueTypes, block.targetType)) {
        errors.push(diagnostic("invalid-conversion", "Выберите тип результата преобразования.", id));
      }
      if (block.type === "consts-int" || block.type === "consts-float") {
        const value = Number(block.value);
        const integer = block.type === "consts-int";
        const valid = integer
          ? Number.isInteger(value) && value >= -2147483648 && value <= 2147483647
          : Number.isFinite(Math.fround(value));
        if (!valid || block.value == null || !String(block.value).trim()) {
          const message = integer
            ? "Введите целое число от −2147483648 до 2147483647."
            : "Введите конечное число в диапазоне float32.";
          errors.push(diagnostic("invalid-constant", message, id));
        }
      }
      if (block.type === "pins-pinMode") {
        const pin = Number(block.pin);
        if (!Number.isInteger(pin) || pin < 0 || pin > 2147483647) {
          errors.push(diagnostic("invalid-pin", "Номер пина должен быть неотрицательным целым числом int32.", id));
        }
      }
    }
  }
  return errors;
}
