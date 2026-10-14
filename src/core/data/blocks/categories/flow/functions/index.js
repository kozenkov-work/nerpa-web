export default {
  isCategory: true,
  label: "Функции",
  start: {
    label: "Начало функции",
    inputs: [],
    outputs: {
      next: {
        label: "След",
        type: "flow"
      }
    },
    build: ({block, linesBuilder}) => {
      return linesBuilder(block.outputs.next.target.id)
    }
  },
  end: {
    label: "Конец функции",
    inputs: {
      prev: {
        label: "Пред",
        type: "flow"
      }
    },
    outputs: [],
    build: ({}) => {
      return []
    }
  }
}
