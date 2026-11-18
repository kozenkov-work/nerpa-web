import { blockColors } from "../../../colors.js";

export default {
  label: "Или",
  color: blockColors.boolean,
  inputs: {
    a: {
      type: "boolean",
      label: "А",
    },
    b: {
      type: "boolean",
      label: "Б",
    },
  },
  outputs: {
    result: {
      type: "boolean",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder, mathOps }) => {
    const aLines = linesBuilder(block.inputs.a.source);
    const bLines = linesBuilder(block.inputs.b.source);

    return [...aLines, ...bLines, lineBuilder().instruction("MATH").arg(mathOps.or).line];
  },
};
