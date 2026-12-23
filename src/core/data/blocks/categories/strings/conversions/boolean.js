import { vmTypes } from "../../../../../consts/valueTypes.js";
import { blockColors } from "../../../../colors.js";

const defaults = { trueText: "true", falseText: "false" };

export default {
  label: "Текст по условию",
  color: blockColors.string,
  inputs: {
    value: { type: "boolean", label: "Логическое" },
  },
  outputs: {
    result: { type: "string", label: "Строка" },
  },
  fields: [
    { name: "trueText", label: "Если true", type: "text", defaultValue: defaults.trueText },
    { name: "falseText", label: "Если false", type: "text", defaultValue: defaults.falseText },
  ],
  fabric: (block) => ({ ...block, ...defaults }),
  build: ({ linesBuilder, block, lineBuilder, strings }) => {
    const value = linesBuilder(block.inputs.value.source);
    const whenTrue = lineBuilder().instruction("CONST").arg(vmTypes.string).arg(strings.push(block.trueText ?? defaults.trueText) - 1).line;
    const whenFalse = lineBuilder().instruction("CONST").arg(vmTypes.string).arg(strings.push(block.falseText ?? defaults.falseText) - 1).line;
    const join = lineBuilder().instruction("CONST").arg(vmTypes.void).arg(0).line;

    return [
      ...value,
      lineBuilder().instruction("JMPF").labelArg(whenFalse.id).line,
      whenTrue,
      lineBuilder().instruction("JMP").labelArg(join.id).line,
      whenFalse,
      join,
      lineBuilder().instruction("POP").line,
    ];
  },
};
