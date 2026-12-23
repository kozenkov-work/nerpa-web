import { valueTypes, variableTypes } from "../../../../consts/valueTypes.js";
import { blockColors } from "../../../colors.js";

export function numericConstant(type) {
  return {
    label: variableTypes[type],
    color: blockColors[type],
    inputs: {},
    outputs: { value: { type, label: "Значение" } },
    fields: [{ name: "value", type: "number", step: type === "int" ? 1 : "any", defaultValue: 0 }],
    fabric: (block) => ({ ...block, value: 0 }),
    build: ({ lineBuilder, block }) => [
      lineBuilder().instruction("CONST").arg(valueTypes[type]).arg(Number(block.value)).line,
    ],
  };
}
