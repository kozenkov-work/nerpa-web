import { blockColors } from "@/core/data/colors";
import Input from "@/shared/components/ui/Input";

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
  content: ({ value, update }) => (
    <Input
      type="text"
      value={value ?? ""}
      onInput={(event) => update?.({ value: event.currentTarget.value })}
    />
  ),
  fabric: (block) => {
    return { ...block, value: "" };
  },
  build: ({ lineBuilder, block, strings }) => {
    const id = strings.length;
    strings.push(block.value ?? "");
    return [lineBuilder().instruction("CONST").arg(2).arg(id).line];
  },
};
