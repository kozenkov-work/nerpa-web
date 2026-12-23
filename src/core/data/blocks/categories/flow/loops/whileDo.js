import { vmTypes } from "../../../../../consts/valueTypes.js";
import { blockColors } from "../../../../colors.js";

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
      optional: true,
    },
    after: {
      type: "flow",
      label: "Следующая",
    },
  },
  build: ({ linesBuilder, block, lineBuilder }) => {
    const conditionLines = linesBuilder(block.inputs.condition.source);
    const bodyLines = block.outputs.start.target
      ? linesBuilder(block.outputs.start.target.id)
      : [];
    const afterLines = linesBuilder(block.outputs.after.target.id);
    if (!afterLines.length) {
      afterLines.push(lineBuilder().instruction("CONST").arg(vmTypes.int).arg(0).line, lineBuilder().instruction("POP").line);
    }

    return [
      ...conditionLines,
      lineBuilder().instruction("JMPF").labelArg(afterLines[0].id).line,
      ...bodyLines,
      lineBuilder().instruction("JMP").labelArg(conditionLines[0].id).line,
      ...afterLines,
    ];
  },
};

