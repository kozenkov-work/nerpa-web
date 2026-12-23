import { functionCall } from "../../core/functionCall.js";
import { blockColors } from "../../core/data/colors.js";
import { blocks, categories } from "../../core/data/blocks/index.js";
import { prepareBlocks } from "../../core/data/blocks/prepareBlocks.js";
import { hasFunctionFlow } from "../../core/data/blocks/signature.js";
import { variableCategory } from "../../core/data/blocks/variableCategory.js";

export function applyBlocks(functions, variables) {
  const next = prepareBlocks({ ...categories, variables: variableCategory(variables) });
  for (const fn of functions) {
    if (fn.fixed) continue;
    next[`my-${fn.id}`] = {
      label: fn.name,
      color: blockColors.custom,
      inputs: fn.inputs,
      outputs: fn.outputs,
      build: ({ block, linesBuilder, lineBuilder, source, callResults, functionParameters }) => {
        const withFlow = hasFunctionFlow(fn);
        const resultSlot = callResults.get(source.id);
        if (withFlow && source.output !== undefined) {
          return [lineBuilder().instruction("GET").arg(resultSlot).line];
        }
        const parameters = Object.entries(functionParameters.get(fn.id));
        const argLines = parameters.flatMap(([name]) => linesBuilder(block.inputs[name].source));
        const callLines = functionCall(fn.id, parameters.map(([, slot]) => slot))
          .map(({ instruction, arg }) => lineBuilder().instruction(instruction).arg(arg).line);
        if (!withFlow) return [...argLines, ...callLines];
        const result = resultSlot === undefined
          ? lineBuilder().instruction("POP").line
          : lineBuilder().instruction("SET").arg(resultSlot).line;
        return [...argLines, ...callLines, result, ...linesBuilder(block.outputs.next.target.id)];
      },
    };
  }
  for (const key of Object.keys(blocks)) delete blocks[key];
  Object.assign(blocks, next);
}
