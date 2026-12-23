import { binaryBuilder } from "./binaryBuilder.js";

import { formatHex } from "./formatHex.js";

export function serializeProgram({ lines, aliases, entries, types = [], variables, strings }) {
  const configRows = ["setup", "loop"].flatMap((id, index) =>
    id in entries ? [`${index}:${entries[id]}`] : [],
  );
  const typeRows = types.map(({ id, base, arg }) =>
    `${formatHex(id, 4)}:${formatHex(base, 4)} ${formatHex(arg, 4)}`);
  const variableRows = variables.map((type, index) => `${index}:${formatHex(type, 2)}`);
  const stringRows = strings.map((value, index) => {
    const text = String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n");
    return `${formatHex(index)}:"${text}"`;
  });
  const code = binaryBuilder(lines, aliases);
  const rows = ["*config", ...configRows, "", "*types", ...typeRows, "", "*variables", ...variableRows, "", "*strings", ...stringRows, "", "*text"];
  if (code) rows.push(code);
  return rows.join("\n");
}
