import { blockColors } from "@/core/data/colors";
import Input from "@/shared/components/ui/Input";

export default {
  label: "Установить значение пина",
  color: blockColors.pin,
  inputs: {
    value: {
      type: "boolean",
      label: "Значение"
    },
    prev: {
      type: "flow",
      label: "Пред"
    },
  },
  outputs: {
    next: {
      type: "flow",
      label: "След"
    }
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
  build: ({ linesBuilder, block, lineBuilder, hostCalls }) => {
    const pin = Number(block.pin) || 0;
    const valueLines = linesBuilder(block.inputs.value.source.id);
    const nextLines = linesBuilder(block.outputs.next.target.id);

    return [
      lineBuilder().instruction("CONST").arg(0).arg(pin).line,
      ...valueLines,
      lineBuilder().instruction("HOST").arg(hostCalls.digital_write).line,
      ...nextLines,
    ];
  }
}
