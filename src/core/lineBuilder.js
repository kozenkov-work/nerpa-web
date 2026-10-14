
export function lineBuilder() {
  const id = crypto.randomUUID()

  const line = {
    id,
    args: []
  };
  
  const builder = {
    line,
    instruction: (name) => {
      line.instruction = name
      return builder
    },
    arg: (value) => {
      line.args = [...line.args, value]
      return builder
    },
    labelArg: (id) => {
      line.args = [...line.args, {label: id}]
      return builder
    }
  }

  return builder
}
