import { blockColors } from "../colors.js";

export function variableCategory(variables) {
  const category = {
    isCategory: true,
    label: "Переменные",
  };

  for (const { id, name, type } of variables) {
    category[`get-${id}`] = {
      label: `Прочитать: ${name}`,
      color: blockColors[type],
      inputs: {},
      outputs: { value: { type, label: "Значение" } },
      build: ({ lineBuilder, variableIds }) => [lineBuilder().instruction("GET").arg(variableIds[id]).line],
    };
    category[`set-${id}`] = {
      label: `Записать: ${name}`,
      color: blockColors[type],
      inputs: {
        prev: { type: "flow", label: "Пред" },
        value: { type, label: "Значение" },
      },
      outputs: { next: { type: "flow", label: "След" } },
      build: ({ block, linesBuilder, lineBuilder, variableIds }) => [
        ...linesBuilder(block.inputs.value.source),
        lineBuilder().instruction("SET").arg(variableIds[id]).line,
        ...linesBuilder(block.outputs.next.target.id),
      ],
    };
  }

  return category;
}
