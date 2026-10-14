export default {
  label: "Прочитать пин",
  inputs: [],
  outputs: {
    value: {
      label: "Значени",
      type: "boolean",
    },
  },
  build: ({lineBuilder, hostCalls}) => {
    return [lineBuilder().instruction('HOST').arg(hostCalls.digital_read).line]
  }
};
