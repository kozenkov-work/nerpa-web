import { vmTypes } from "../../../../consts/valueTypes.js";
import { blockColors } from "../../../colors.js";

export default {
  label: "Установить значение пина",
  color: blockColors.pin,
  inputs: {
    prev: {
      type: "flow",
      label: "Пред"
    },
    value: {
      type: "boolean",
      label: "Значение"
    },
  },
  outputs: {
    next: {
      type: "flow",
      label: "След"
    }
  },
  fields: [{ name: "pin", label: "Номер пина", type: "number", defaultValue: 0 }],
  fabric: (block) => {
    return { ...block, pin: 0 };
  },
  build: ({ linesBuilder, block, lineBuilder, hostCalls, hostCall = "digital_write" }) => {
    const pin = Number(block.pin) || 0;
    const valueLines = linesBuilder(block.inputs.value.source);
    const nextLines = linesBuilder(block.outputs.next.target.id);

    return [
      lineBuilder().instruction("CONST").arg(vmTypes.int).arg(pin).line,
      ...valueLines,
      lineBuilder().instruction("HOST").arg(hostCalls[hostCall]).line,
      ...nextLines,
    ];
  }
}
