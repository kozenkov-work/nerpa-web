import { vmTypes } from "../../../../consts/valueTypes.js";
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
  fields: [{ name: "pin", label: "Номер пина", type: "number", defaultValue: 0 }],
  fabric: (block) => {
    return { ...block, pin: 0 };
  },
  build: ({ lineBuilder, block, hostCalls, hostCall = "digital_read" }) => {
    const pin = Number(block.pin) || 0;
    return [
      lineBuilder().instruction("CONST").arg(vmTypes.int).arg(pin).line,
      lineBuilder().instruction("HOST").arg(hostCalls[hostCall]).line,
    ];
  }
};
