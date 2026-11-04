import { blockColors } from "@/core/data/colors";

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
    const aLines = linesBuilder(block.inputs.a.source.id);
    const bLines = linesBuilder(block.inputs.b.source.id);

    return [...aLines, ...bLines, lineBuilder().instruction("MATH").arg(mathOps.or).line];
  },
};
