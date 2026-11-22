import { binaryBuilder } from "./binaryBuilder.js";

export function serializeProgram({ lines, aliases, entries, variables, strings }) {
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
