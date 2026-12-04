import { blockColors } from "../../../colors.js";

export default {
  label: "Подождать",
  color: blockColors.flow,
  inputs: {
    prev: { type: "flow", label: "Пред" },
    timeout: { type: "number", label: "Задержка (мс)" },
  },
  outputs: {
    next: { type: "flow", label: "След" },
  },
  build: ({ block, linesBuilder, lineBuilder, hostCalls }) => [
    ...linesBuilder(block.inputs.timeout.source),
    lineBuilder().instruction("HOST").arg(hostCalls.time_delay).line,
    ...linesBuilder(block.outputs.next.target.id),
  ],
};
