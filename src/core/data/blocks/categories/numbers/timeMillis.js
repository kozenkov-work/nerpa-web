import { blockColors } from "../../../colors.js";

export default {
  label: "Время с запуска (мс)",
  color: blockColors.number,
  inputs: {},
  outputs: {
    value: { type: "number", label: "Время (мс)" },
  },
  build: ({ lineBuilder, hostCalls }) => [
    lineBuilder().instruction("HOST").arg(hostCalls.time_millis).line,
  ],
};
