export const pythonFilename = "main.py";

export function validEntryName(name) {
  return typeof name === "string" && name.trim() && !/[/\\\u0000-\u001F]/u.test(name)
    && name !== "." && name !== "..";
}
