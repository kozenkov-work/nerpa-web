import { vmTypes } from "../../../../consts/valueTypes.js";
import { blockColors } from "../../../colors.js";

const defaultMode = 1;
const modeOptions = [
  { value: 0, label: "Вход" },
  { value: 1, label: "Выход" },
  { value: 2, label: "Вход с подтяжкой к питанию" },
  { value: 3, label: "Вход с подтяжкой к земле" },
];

export function normalizeMode(value) {
  const mode = Number(value ?? defaultMode);
  return modeOptions.some((option) => option.value === mode) ? mode : defaultMode;
}

export default {
  label: "Инициализация пина",
  color: blockColors.pin,
  inputs: {
    prev: {
      type: "flow",
      label: "Пред"
    }
  },
  outputs: {
    next: {
      type: "flow",
      label: "След"
    }
  },
  fields: [
    { name: "name", label: "Имя", type: "text", defaultValue: "" },
    { name: "pin", label: "Номер пина", type: "number", defaultValue: 0 },
    { name: "mode", label: "Режим", defaultValue: defaultMode, options: modeOptions, normalize: normalizeMode },
  ],
  fabric: (block) => {
    return { ...block, pin: 0, mode: defaultMode };
  },
  build: ({ linesBuilder, block, lineBuilder, hostCalls }) => {
    const pin = Number(block.pin) || 0;
    const nextLines = linesBuilder(block.outputs.next.target.id);

    return [
      lineBuilder().instruction("CONST").arg(vmTypes.int).arg(pin).line,
      lineBuilder().instruction("CONST").arg(vmTypes.int).arg(normalizeMode(block.mode)).line,
      lineBuilder().instruction("HOST").arg(hostCalls.pin_mode).line,
      ...nextLines,
    ];
  },
}
