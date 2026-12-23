import { inferBlockTypes } from "../inferBlockTypes.js";
import { blockShape, createDiagnostic, diagnosticLocation } from "../diagnostics.js";
import { hasFunctionFlow } from "../data/blocks/signature.js";
import { endType, isFlowCall, startType } from "./blockTypes.js";

export function graph(fn) {
  const blocks = fn.blocks;
  const entries = Object.entries(blocks);
  const starts = entries.filter(([, block]) => block.type === startType).map(([id]) => id);
  const ends = entries.filter(([, block]) => block.type === endType).map(([id]) => id);
  const withFlow = hasFunctionFlow(fn);
  const root = withFlow ? starts[0] : ends[0];
  const nodes = new Map();
  const cycles = new Set();
  const path = new Set();

  function visit(id) {
    if (path.has(id)) cycles.add(id);
    if (!blocks[id] || nodes.has(id)) return;
    const block = blocks[id];
    const shape = blockShape(block.type, fn, block);
    nodes.set(id, { block, shape });
    path.add(id);
    for (const name of Object.keys(shape?.inputs || {})) {
      const input = block.inputs?.[name];
      if (!input?.source || shape.inputs[name].type === "flow") continue;
      const sourceId = input.source.id;
      if ((withFlow && sourceId === root) || isFlowCall(blocks[sourceId])) continue;
      visit(sourceId);
    }
    for (const name of Object.keys(shape?.outputs || {})) {
      const output = block.outputs?.[name];
      if (output?.target && shape.outputs[name].type === "flow") visit(output.target.id);
    }
    path.delete(id);
  }

  if (root) visit(root);
  const missingStart = fn.fixed && !root && entries.find(([, block]) =>
    [...Object.values(block.inputs || {}), ...Object.values(block.outputs || {})].some((port) => port.type === "flow"),
  )?.[0];
  const diagnostic = (code, message, blockId, port) =>
    createDiagnostic(code, message, diagnosticLocation(fn, blockId, blocks[blockId], port));
  return { fn, resolved: inferBlockTypes(blocks), entries, starts, ends, root, missingStart, nodes, cycles, diagnostic, conditionEnds: new Map(), bodyOutputs: new Set() };
}
