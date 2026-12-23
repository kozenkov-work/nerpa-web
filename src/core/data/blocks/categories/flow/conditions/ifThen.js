import { vmTypes } from "../../../../../consts/valueTypes.js";
import { blockColors } from "../../../../colors.js";

export default {
  label: "Если",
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
    then: {
      type: "flow",
      label: "Тогда",
    },
    else: {
      type: "flow",
      label: "Иначе",
    },
  },
  build: ({ linesBuilder, block, lineBuilder, conditionEnd }) => {
    const conditionLines = linesBuilder(block.inputs.condition.source);
    const thenLines = linesBuilder(block.outputs.then.target.id, conditionEnd.id);
    const elseLines = linesBuilder(block.outputs.else.target.id, conditionEnd.id);
    const afterLines = linesBuilder(conditionEnd.next);
    if (!afterLines.length) {
      afterLines.push(lineBuilder().instruction("CONST").arg(vmTypes.int).arg(0).line, lineBuilder().instruction("POP").line);
    }
    const afterId = afterLines[0].id;

    return [
      ...conditionLines,
      lineBuilder().instruction("JMPF").labelArg(elseLines[0]?.id ?? afterId).line,
      ...thenLines,
      ...(elseLines.length ? [lineBuilder().instruction("JMP").labelArg(afterId).line] : []),
      ...elseLines,
      ...afterLines,
    ];
  },
};
