import { blockColors } from "../../../../colors.js";

export default {
  label: "Равно",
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
      type: "boolean",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder }) => {
    const aLines = linesBuilder(block.inputs.a.source);
    const bLines = linesBuilder(block.inputs.b.source);

    return [...aLines, ...bLines, lineBuilder().instruction("EQ").line];
  },
};
