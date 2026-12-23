import { blockColors } from "../colors.js";

export function variableCategory(variables) {
  const category = {
    isCategory: true,
    label: "Переменные",
  };

  for (const { id, name, type } of variables) {
    category[`get-${id}`] = {
      variableAccess: { id, kind: "variable:read" },
      label: `Прочитать: ${name}`,
      color: blockColors[type],
      inputs: {},
      outputs: { value: { type, label: "Значение" } },
      build: ({ lineBuilder, variableIds }) => [lineBuilder().instruction("GET").arg(variableIds[id]).line],
    };
    category[`set-${id}`] = {
      variableAccess: { id, kind: "variable:write" },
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

export function syncVariableBlocks(fn, id, type) {
  const blocks = { ...fn.blocks };
  const positions = type ? fn.positions : { ...fn.positions };
  const readType = `variables-get-${id}`;
  const writeType = `variables-set-${id}`;
  const changed = new Set();

  for (const [blockId, block] of Object.entries(blocks)) {
    const side = block.type === readType ? "outputs" : block.type === writeType ? "inputs" : null;
    if (!side) continue;

    changed.add(blockId);
    if (type) {
      const sockets = block[side];
      blocks[blockId] = { ...block, [side]: { ...sockets, value: { ...sockets.value, type } } };
    } else {
      delete blocks[blockId];
      delete positions[blockId];
    }
  }
  if (!changed.size) return fn;
  if (type) return { ...fn, blocks };

  const next = Object.fromEntries(Object.entries(blocks).map(([blockId, block]) => {
    const inputs = Object.fromEntries(Object.entries(block.inputs).map(([name, socket]) => {
      const { source } = socket;
      const disconnect = source && (changed.has(blockId) || changed.has(source.id))
        && blocks[source.id]?.outputs[source.output]?.type !== socket.type;
      return [name, disconnect ? { ...socket, source: null } : socket];
    }));
    const outputs = Object.fromEntries(Object.entries(block.outputs).map(([name, socket]) => {
      const { target } = socket;
      const disconnect = target && (changed.has(blockId) || changed.has(target.id))
        && blocks[target.id]?.inputs[target.input]?.type !== socket.type;
      return [name, disconnect ? { ...socket, target: null } : socket];
    }));
    return [blockId, { ...block, inputs, outputs }];
  }));
  return { ...fn, blocks: next, positions };
}
