import { blockColors } from "../../../../colors.js";

export default {
  label: "Меньше",
  color: blockColors.number,
  inputs: {
    a: {
      type: "number",
      label: "А",
    },
    b: {
      type: "number",
      label: "Б",
    },
  },
  outputs: {
    result: {
      type: "boolean",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder }) => {
    const aLines = linesBuilder(block.inputs.a.source);
    const bLines = linesBuilder(block.inputs.b.source);

    return [...aLines, ...bLines, lineBuilder().instruction("LT").line];
  },
};
