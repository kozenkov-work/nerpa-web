import { blockColors } from "@/core/data/colors";

export default {
  label: "Вычетание",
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
      type: "number",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder, mathOps }) => {
    const aLines = linesBuilder(block.inputs.a.source.id);
    const bLines = linesBuilder(block.inputs.b.source.id);

    return [...aLines, ...bLines, lineBuilder().instruction("MATH").arg(mathOps.sub).line];
  },
};
