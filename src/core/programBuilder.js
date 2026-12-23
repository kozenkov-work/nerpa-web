import { serializeProgram } from "./serializeProgram.js";
import { buildFunctionLines } from "./linesBuilder.js";
import { syncFunctionBlocks } from "./data/blocks/signature.js";
import { collectPins } from "./data/blocks/pinCategory.js";
import { lineBuilder } from "./lineBuilder.js";
import { valueTypes, vmTypes } from "./consts/valueTypes.js";
import { analyzeProgram } from "./programChecks.js";
import { ProgramValidationError } from "./diagnostics.js";

export function buildProgram(functions = [], declaredVariables = []) {
  const prepared = functions.map((fn) => ({ ...fn, blocks: syncFunctionBlocks(fn) }));
  const pins = collectPins(prepared);
  const { diagnostics, conditionEnds, resolved } = analyzeProgram(prepared, declaredVariables, pins);
  if (diagnostics.length) throw new ProgramValidationError(diagnostics);

  const strings = [];
  const variables = declaredVariables.map(({ type }) => valueTypes[type]);
  const variableIds = Object.fromEntries(declaredVariables.map(({ id }, index) => [id, index]));
  const lines = [];
  const aliases = {};
  const entries = {};

  // Validation rejects calls to empty functions. Only emitted functions need slots.
  const emitted = prepared.filter((fn) => fn.fixed || Object.keys(fn.blocks).length > 0);
  const functionParameters = new Map(emitted.map((fn) => [
    fn.id,
    Object.fromEntries(Object.entries(fn.inputs || {})
      .filter(([, socket]) => socket.type !== "flow")
      .map(([name, socket]) => [name, variables.push(valueTypes[socket.type]) - 1])),
  ]));

  for (const fn of emitted) {
    const callResults = new Map();
    for (const [id, block] of Object.entries(fn.blocks)) {
      if (!block.type.startsWith("my-") || block.outputs.next?.type !== "flow") continue;
      const result = Object.values(block.outputs).find((port) => port.type !== "flow");
      if (result) callResults.set(id, variables.push(valueTypes[result.type]) - 1);
    }
    const fnLines = buildFunctionLines(resolved.get(fn.id), strings, functionParameters.get(fn.id), variableIds, conditionEnds.get(fn.id), pins, callResults, functionParameters);
    if (fn.fixed && fnLines.at(-1)?.instruction !== "RET") {
      fnLines.push(
        lineBuilder().instruction("CONST").arg(vmTypes.void).arg(0).line,
        lineBuilder().instruction("RET").line,
      );
    }
    if (!fnLines.length) continue;

    entries[fn.id] = lines.length;
    aliases[fn.id] = fnLines[0].id;
    lines.push(...fnLines);
  }

  return serializeProgram({ lines, aliases, entries, variables, strings });
}
