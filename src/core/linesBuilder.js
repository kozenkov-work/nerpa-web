import { lineBuilder } from "./lineBuilder.js";
import hostCalls from "./consts/hostCalls.js";
import mathOps from "./consts/mathOps.js";
import { getBlockDefinition } from "./data/blocks/index.js";

export function buildFunctionLines(blocks, strings = [], parameters = {}, variableIds = {}, conditionEnds = new Map(), pins, callResults = new Map()) {
  const start = Object.keys(blocks).find((id) => blocks[id].type === "flow-functions-start");
  const end = Object.keys(blocks).find((id) => blocks[id].type === "flow-functions-end");
  const first = start && Object.values(blocks[start].outputs).some((output) => output.type === "flow")
    ? start
    : end;
  if (!first) return [];

  const buildLines = (source, stopAt) => {
    const { id, output } = typeof source === "string" ? { id: source } : source;
    if (id === stopAt) return [];
    const block = blocks[id];
    if (block.type === "flow-functions-start" && block.outputs[output] && block.outputs[output].type !== "flow") {
      return [lineBuilder().instruction("GET").arg(parameters[output]).line];
    }

    const conditionEnd = conditionEnds.get(id);
    return getBlockDefinition(block.type).build({
      lineBuilder,
      linesBuilder: (next, end = stopAt) => buildLines(next, end),
      conditionEnd: conditionEnd && { id: conditionEnd, next: blocks[conditionEnd].outputs.next.target.id },

      hostCalls,
      mathOps,
      variableIds,
      pins,
      source: { id, output },
      callResults,
      block,
      strings,
    });
  };

  const lines = buildLines(first);
  if (!lines.length) return [];

  return [
    ...Object.values(parameters).reverse().map((id) => lineBuilder().instruction("SET").arg(id).line),
    ...lines,
  ];
}
