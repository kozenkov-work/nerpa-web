import { vmTypes } from "../../../../consts/valueTypes.js";
import { blockColors } from "../../../colors.js";

export default {
  label: "Логическое",
  color: blockColors.boolean,
  inputs: {},
  outputs: {
    value: {
      type: "boolean",
      label: "Значение",
    },
  },
  fields: [{ name: "value", defaultValue: false, options: [
    { value: true, label: "Истинно" },
    { value: false, label: "Ложно" },
  ] }],
  fabric: (block) => {
    return { ...block, value: false };
  },
  build: ({ lineBuilder, block }) => {
    return [lineBuilder().instruction("CONST").arg(vmTypes.boolean).arg(block.value ? 1 : 0).line];
  },
};
