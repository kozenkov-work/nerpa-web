import { signal } from "@preact/signals";

const emptySignature = { inputs: {}, outputs: {} };
export const signature = signal(emptySignature);

export const defaultResult = { label: "Результат", type: "int" };
export const flowInput = { label: "Пред", type: "flow" };
export const flowOutput = { label: "След", type: "flow" };

export function hasFunctionFlow(fn) {
  return Boolean(fn.fixed || (fn.inputs?.prev?.type === "flow" && fn.outputs?.next?.type === "flow"));
}

export function setSignature(fn) {
  signature.value = fn || emptySignature;
}

export function startSockets(fn = signature.value) {
  if (!fn.fixed && hasFunctionFlow(fn)) {
    const { prev, ...inputs } = fn.inputs;
    return { inputs: {}, outputs: { next: flowOutput, ...inputs } };
  }
  return { inputs: {}, outputs: fn.inputs || {} };
}

export function endSockets(fn = signature.value) {
  if (!fn.fixed && hasFunctionFlow(fn)) {
    const { next, ...outputs } = fn.outputs;
    return { inputs: { prev: flowInput, ...outputs }, outputs: {} };
  }
  return { inputs: fn.outputs || {}, outputs: {} };
}

export function withInitialBoundaries(fn) {
  const start = crypto.randomUUID();
  const end = crypto.randomUUID();
  const blocks = {
    [start]: { type: "flow-functions-start" },
    [end]: { type: "flow-functions-end" },
  };
  return {
    ...fn,
    blocks: syncFunctionBlocks({ ...fn, blocks }),
    positions: {
      [start]: { x: 360, y: 180 },
      [end]: { x: 760, y: 180 },
    },
  };
}

export function syncFunctionBlocks(fn, callee) {
  const blocks = fn.blocks || {};
  const shapes = Object.fromEntries(Object.entries(blocks).flatMap(([id, block]) => {
    if (callee && block.type === `my-${callee.id}`) return [[id, callee]];
    if (block.type === "flow-functions-start") return [[id, startSockets(fn)]];
    if (block.type === "flow-functions-end") return [[id, endSockets(fn)]];
    return [];
  }));
  if (!Object.keys(shapes).length) return blocks;

  return Object.fromEntries(Object.entries(blocks).map(([id, block]) => {
    const shape = shapes[id] || block;
    const inputs = Object.fromEntries(Object.entries(shape.inputs || {}).map(([name, socket]) => {
      const current = block.inputs?.[name];
      const source = current?.source;
      const from = shapes[source?.id];
      return [name, {
        type: socket.type,
        ...(source && current.type === socket.type && (!from || from.outputs[source.output]?.type === blocks[source.id]?.outputs?.[source.output]?.type)
          ? { source }
          : {}),
      }];
    }));
    const outputs = Object.fromEntries(Object.entries(shape.outputs || {}).map(([name, socket]) => {
      const current = block.outputs?.[name];
      const target = current?.target;
      const to = shapes[target?.id];
      return [name, {
        type: socket.type,
        target: target && current.type === socket.type && (!to || to.inputs[target.input]?.type === blocks[target.id]?.inputs?.[target.input]?.type)
          ? target
          : null,
      }];
    }));
    return [id, { ...block, inputs, outputs }];
  }));
}
