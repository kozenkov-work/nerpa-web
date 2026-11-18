import { blockColors } from "../../../../colors.js";

export default {
  label: "Сложение",
  color: blockColors.string,
  inputs: {
    a: {
      type: "string",
      label: "А",
    },
    b: {
      type: "string",
      label: "Б",
    },
  },
  outputs: {
    result: {
      type: "string",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder, mathOps }) => {
    const aLines = linesBuilder(block.inputs.a.source);
    const bLines = linesBuilder(block.inputs.b.source);

    return [...aLines, ...bLines, lineBuilder().instruction("MATH").arg(mathOps.addString).line];
  },
};
