import { blockColors } from "@/core/data/colors";
import Input from "@/shared/components/ui/Input";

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
  content: ({ value, update }) => (
    <Input
      type="number"
      value={value ?? 0}
      onInput={(event) => update?.({ value: event.currentTarget.value })}
    />
  ),
  fabric: (block) => {
    return { ...block, value: 0 };
  },
  build: ({ lineBuilder, block }) => {
    return [lineBuilder().instruction("CONST").arg(0).arg(Number(block.value) || 0).line];
  },
};
