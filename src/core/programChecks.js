import { checkBlockValues } from "./programChecks/values.js";
import { collectPins } from "./data/blocks/pinCategory.js";
import { checkFunctionBoundaries, checkUnreachableBlocks } from "./programChecks/boundaries.js";
import { checkFlowBodies } from "./programChecks/flowBodies.js";
import { graph } from "./programChecks/graph.js";
import { checkVariableInitialization } from "./programChecks/initialization.js";
import { checkPorts } from "./programChecks/ports.js";
import { checkBlockReferences, checkCycles, checkRecursiveCalls } from "./programChecks/references.js";

const graphChecks = [checkFunctionBoundaries, checkUnreachableBlocks, checkBlockReferences, checkFlowBodies, checkPorts, checkBlockValues, checkCycles, checkRecursiveCalls];
const executionChecks = [checkVariableInitialization];

export function validateProgram(functions, variables) {
  return analyzeProgram(functions, variables).diagnostics;
}

export function analyzeProgram(functions, variables, pins = collectPins(functions)) {
  const graphs = new Map(functions.map((fn) => [fn.id, graph(fn)]));
  const calls = new Set([...graphs.values()].flatMap(({ nodes }) =>
    [...nodes.values()].map(({ block }) => block.type).filter((type) => type.startsWith("my-")).map((type) => type.slice(3)),
  ));
  const context = { graphs, calls, pins, variables: new Map(variables.map((variable) => [variable.id, variable])) };
  const errors = graphChecks.flatMap((check) => check(context));
  if (!errors.length) errors.push(...executionChecks.flatMap((check) => check(context)));
  return {
    resolved: new Map([...graphs].map(([id, graph]) => [id, graph.resolved])),
    diagnostics: [...new Map(errors.map((error) => [JSON.stringify(error), error])).values()],
    conditionEnds: new Map([...graphs].map(([id, graph]) => [id, graph.conditionEnds])),
  };
}
