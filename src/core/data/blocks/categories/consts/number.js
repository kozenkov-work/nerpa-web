import { blockColors } from "../../../colors.js";

export default {
  label: "Число",
  color: blockColors.number,
  inputs: {},
  outputs: {
    value: {
      type: "number",
      label: "Значение",
    },
  },
  fields: [{ name: "value", type: "number", defaultValue: 0 }],
  fabric: (block) => {
    return { ...block, value: 0 };
  },
  build: ({ lineBuilder, block }) => {
    return [lineBuilder().instruction("CONST").arg(0).arg(Number(block.value) || 0).line];
  },
};
