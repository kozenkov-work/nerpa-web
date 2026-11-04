import { blockColors } from "@/core/data/colors";
import Input from "@/shared/components/ui/Input";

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
  content: ({ pin, update }) => (
    <Input
      type="number"
      value={pin ?? 0}
      onInput={(event) => update?.({ pin: event.currentTarget.value })}
    />
  ),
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
