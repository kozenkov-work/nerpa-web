import { blockColors } from "@/core/data/colors";

export default {
  label: "Не",
  color: blockColors.boolean,
  inputs: {
    value: {
      type: "boolean",
      label: "Значение",
    },
  },
  outputs: {
    result: {
      type: "boolean",
      label: "Результат",
    },
  },
  build: ({ linesBuilder, block, lineBuilder, mathOps }) => {
    const valueLines = linesBuilder(block.inputs.value.source.id);

    return [...valueLines, lineBuilder().instruction("MATH").arg(mathOps.not).line];
  },
};
