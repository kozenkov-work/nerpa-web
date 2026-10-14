export default {
  label: "Установить значение пина",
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
  build: ({linesBuilder, block, lineBuilder, hostCalls}) => {
    const valueLines = linesBuilder(block.inputs.value.source.id);
    const nextLines = linesBuilder(block.outputs.next.target.id)

    return [...valueLines, lineBuilder().instruction('HOST').arg(hostCalls.digital_write).line, ...nextLines]
  }
}
