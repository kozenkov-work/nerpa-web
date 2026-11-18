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
      optional: true,
    },
    else: {
      type: "flow",
      label: "Иначе",
      optional: true,
    },
  },
  build: ({ linesBuilder, block, lineBuilder }) => {
    const conditionLines = linesBuilder(block.inputs.condition.source);
    const thenLines = block.outputs.then.target
      ? linesBuilder(block.outputs.then.target.id)
      : [];
    const elseLines = block.outputs.else.target
      ? linesBuilder(block.outputs.else.target.id)
      : [];
    const join = lineBuilder().instruction("CONST").arg(0).arg(0).line;
    const drop = lineBuilder().instruction("POP").line;

    if (!elseLines.length) {
      return [
        ...conditionLines,
        lineBuilder().instruction("JMPF").labelArg(join.id).line,
        ...thenLines,
        join,
        drop,
      ];
    }

    return [
      ...conditionLines,
      lineBuilder().instruction("JMPF").labelArg(elseLines[0].id).line,
      ...thenLines,
      lineBuilder().instruction("JMP").labelArg(join.id).line,
      ...elseLines,
      join,
      drop,
    ];
  },
};
