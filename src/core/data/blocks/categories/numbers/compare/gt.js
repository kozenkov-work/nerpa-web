import { blockColors } from "@/core/data/colors";

export default {
  label: "Больше",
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
    const aLines = linesBuilder(block.inputs.a.source.id);
    const bLines = linesBuilder(block.inputs.b.source.id);

    return [...aLines, ...bLines, lineBuilder().instruction("GT").line];
  },
};
