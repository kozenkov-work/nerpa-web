import { blockColors } from "@/core/data/colors";

export default {
  label: "Пока",
  color: blockColors.flow,
  inputs: {
    condition: {
      type: "boolean",
      label: "Условие",
    },
    prev: {
      type: "flow",
      label: "Предыдущая",
    },
  },
  outputs: {
    start: {
      type: "flow",
      label: "Начало тела",
    },
    after: {
      type: "flow",
      label: "Следующая",
    },
  },
  build: ({ linesBuilder, block, lineBuilder }) => {
    const conditionLines = linesBuilder(block.inputs.condition.source.id);
    const bodyLines = block.outputs.start.target
      ? linesBuilder(block.outputs.start.target.id)
      : [];
    const afterLines = linesBuilder(block.outputs.after.target.id);

    return [
      ...conditionLines,
      lineBuilder().instruction("JMPF").labelArg(afterLines[0].id).line,
      ...bodyLines,
      lineBuilder().instruction("JMP").labelArg(conditionLines[0].id).line,
      ...afterLines,
    ];
  },
};

