import { blockColors } from "../../../colors.js";

export default {
  label: "Вывести в консоль",
  color: blockColors.flow,
  inputs: {
    prev: { type: "flow", label: "Пред" },
    message: { type: "string", label: "Сообщение" },
  },
  outputs: {
    next: { type: "flow", label: "След" },
  },
  build: ({ block, linesBuilder, lineBuilder, hostCalls }) => [
    ...linesBuilder(block.inputs.message.source),
    lineBuilder().instruction("HOST").arg(hostCalls.debug_print).line,
    lineBuilder().instruction("POP").line,
    ...linesBuilder(block.outputs.next.target.id),
  ],
};
