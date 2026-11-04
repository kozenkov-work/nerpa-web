import { blockColors } from "@/core/data/colors";

export default {
  isCategory: true,
  label: "Функции",
  color: blockColors.flow,
  start: {
    label: "Начало функции",
    color: blockColors.flow,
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
    color: blockColors.flow,
    inputs: {
      prev: {
        label: "Пред",
        type: "flow",
      },
    },
    outputs: [],
    build: ({ lineBuilder }) => {
      return [lineBuilder().instruction("RET").line];
    },
  },
}
