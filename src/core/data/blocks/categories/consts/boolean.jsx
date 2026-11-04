import { blockColors } from "@/core/data/colors";
import Select from "@/shared/components/ui/Select";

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
  content: ({ value, update }) => (
    <Select
      value={Boolean(value)}
      options={[
        { value: true, label: "Истинно" },
        { value: false, label: "Ложно" },
      ]}
      onChange={(next) => update?.({ value: next })}
    />
  ),
  fabric: (block) => {
    return { ...block, value: false };
  },
  build: ({ lineBuilder, block }) => {
    return [lineBuilder().instruction("CONST").arg(1).arg(block.value ? 1 : 0).line];
  },
};
