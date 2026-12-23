import { vmTypes } from "../../../../../consts/valueTypes.js";
import { blockColors } from "../../../../colors.js";
import { startSockets, endSockets } from "../../../signature.js";

export default {
  isCategory: true,
  label: "Функции",
  color: blockColors.flow,
  start: {
    label: "Начало функции",
    color: blockColors.flow,
    sockets: startSockets,
    build: ({ block, linesBuilder }) => {
      const flow = Object.values(block.outputs).find((output) => output.type === "flow");
      return flow?.target ? linesBuilder(flow.target.id) : [];
    },
  },
  end: {
    label: "Конец функции",
    color: blockColors.flow,
    sockets: endSockets,
    build: ({ block, linesBuilder, lineBuilder }) => {
      const result = Object.values(block.inputs).find((input) => input.type !== "flow");
      if (!result) return [
        lineBuilder().instruction("CONST").arg(vmTypes.void).arg(0).line,
        lineBuilder().instruction("RET").line,
      ];
      if (!result.source) return [];

      return [...linesBuilder(result.source), lineBuilder().instruction("RET").line];
    },
  },
};
