import { blockColors } from "../../../../colors.js";

export default {
  label: "Число в строку",
  color: blockColors.string,
  inputs: {
    value: { type: "number", label: "Число" },
  },
  outputs: {
    result: { type: "string", label: "Строка" },
  },
  build: ({ linesBuilder, block, lineBuilder, mathOps }) => [
    ...linesBuilder(block.inputs.value.source),
    lineBuilder().instruction("MATH").arg(mathOps.numberToString).line,
  ],
};
