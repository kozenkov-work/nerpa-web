import { blockColors } from "@/core/data/colors";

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
    const aLines = linesBuilder(block.inputs.a.source.id);
    const bLines = linesBuilder(block.inputs.b.source.id);

    return [...aLines, ...bLines, lineBuilder().instruction("EQ").line];
  },
};
