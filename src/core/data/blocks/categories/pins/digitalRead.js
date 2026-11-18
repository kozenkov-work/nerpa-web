import { blockColors } from "../../../colors.js";

export default {
  label: "Прочитать пин",
  color: blockColors.pin,
  inputs: [],
  outputs: {
    value: {
      label: "Значение",
      type: "boolean",
    },
  },
  fields: [{ name: "pin", type: "number", defaultValue: 0 }],
  fabric: (block) => {
    return { ...block, pin: 0 };
  },
  build: ({ lineBuilder, block, hostCalls }) => {
    const pin = Number(block.pin) || 0;
    return [
      lineBuilder().instruction("CONST").arg(0).arg(pin).line,
      lineBuilder().instruction("HOST").arg(hostCalls.digital_read).line,
    ];
  }
};
