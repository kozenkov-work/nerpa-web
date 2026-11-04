import { binaryBuilder } from "./binaryBuilder";
import { linesBuilder } from "./linesBuilder";

export function buildProgram(functions) {
  const strings = [];
  const lines = [];
  const starts = [];

  for (const fn of functions || []) {
    const blocks = fn.blocks || {};
    const root = Object.entries(blocks).find(([, block]) => block.type === "flow-functions-start");
    if (!root) continue;
    if (!blocks[root[0]].outputs?.next?.target?.id) continue;

    const fnLines = linesBuilder(blocks, strings)(root[0]);
    if (!fnLines.length) continue;
    starts.push(lines.length);
    lines.push(...fnLines);
  }

  const functionRows = starts.map((line, index) => `${index}:${line}`);
  const stringRows = strings.map((value, index) => {
    const text = String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n");
    return `${index}:"${text}"`;
  });
  const code = binaryBuilder(lines);
  const rows = ["*functions", ...functionRows, "", "*strings", ...stringRows, "", "*code"];
  if (code) rows.push(code);
  return rows.join("\n");
}
