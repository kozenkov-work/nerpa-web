import { blockColors } from "@/core/data/colors";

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
    const aLines = linesBuilder(block.inputs.a.source.id);
    const bLines = linesBuilder(block.inputs.b.source.id);

    return [...aLines, ...bLines, lineBuilder().instruction("MATH").arg(mathOps.addString).line];
  },
};
