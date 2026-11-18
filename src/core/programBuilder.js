import { binaryBuilder } from "./binaryBuilder.js";
import { buildFunctionLines } from "./linesBuilder.js";
import { syncFunctionBlocks } from "./data/blocks/signature.js";
import { lineBuilder } from "./lineBuilder.js";
import { valueTypes } from "./consts/valueTypes.js";
import { validateProgram } from "./programChecks.js";
import { ProgramValidationError } from "./diagnostics.js";

export function buildProgram(functions = [], declaredVariables = []) {
  const prepared = functions.map((fn) => ({ ...fn, blocks: syncFunctionBlocks(fn) }));
  const diagnostics = validateProgram(prepared, declaredVariables);
  if (diagnostics.length) throw new ProgramValidationError(diagnostics);

  const strings = [];
  const variables = declaredVariables.map(({ type }) => valueTypes[type]);
  const variableIds = Object.fromEntries(declaredVariables.map(({ id }, index) => [id, index]));
  const lines = [];
  const aliases = {};
  const entries = {};

  for (const fn of prepared) {
    const parameters = Object.fromEntries(Object.entries(fn.inputs || {})
      .filter(([, socket]) => socket.type !== "flow")
      .map(([name, socket]) => [name, variables.push(valueTypes[socket.type]) - 1]));
    const fnLines = buildFunctionLines(fn.blocks, strings, parameters, variableIds);
    if (fn.fixed && fnLines.at(-1)?.instruction !== "RET") {
      fnLines.push(lineBuilder().instruction("RET").line);
    }
    if (!fnLines.length) continue;

    entries[fn.id] = lines.length;
    aliases[fn.id] = fnLines[0].id;
    lines.push(...fnLines);
  }

  const configRows = ["setup", "loop"].flatMap((id, index) =>
    id in entries ? [`${index}:${entries[id]}`] : [],
  );
  const variableRows = variables.map((type, index) => `${index}:${type}`);
  const stringRows = strings.map((value, index) => {
    const text = String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n");
    return `${index}:"${text}"`;
  });
  const code = binaryBuilder(lines, aliases);
  const rows = ["*config", ...configRows, "", "*variables", ...variableRows, "", "*strings", ...stringRows, "", "*code"];
  if (code) rows.push(code);
  return rows.join("\n");
}
