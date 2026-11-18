import { blockColors } from "../../../colors.js";

export default {
  label: "Строка",
  color: blockColors.string,
  inputs: {},
  outputs: {
    value: {
      type: "string",
      label: "Значение",
    },
  },
  fields: [{ name: "value", type: "text", defaultValue: "" }],
  fabric: (block) => {
    return { ...block, value: "" };
  },
  build: ({ lineBuilder, block, strings }) => {
    const id = strings.length;
    strings.push(block.value ?? "");
    return [lineBuilder().instruction("CONST").arg(2).arg(id).line];
  },
};
