import { pythonFilename, validEntryName } from "./fileNames.js";
import { buildPythonStub, pythonStubFilename } from "./stub.js";

export { pythonFilename };
export const initialPythonSource = "def setup() -> None:\n    pass\n\n\ndef loop() -> None:\n    pass\n";

function validEntries(entries) {
  if (!Array.isArray(entries)) return false;
  const names = new Set();
  return entries.every((entry) => {
    const name = entry?.name;
    if (!validEntryName(name) || names.has(name)) return false;
    names.add(name);
    if (entry.type === "file") return typeof entry.source === "string";
    return entry.type === "directory" && validEntries(entry.children);
  });
}

export function validPythonFiles(files) {
  return validEntries(files) && !files.some((entry) => entry.name === pythonFilename && entry.type !== "file");
}

function normalizeEntries(entries) {
  return entries.map(({ name, type, source, children }) => type === "file"
    ? { name, type, source: source.replace(/\r\n?/g, "\n") }
    : { name, type, children: normalizeEntries(children) });
}

export function normalizePythonFiles(files, legacySource) {
  const entries = validPythonFiles(files) ? normalizeEntries(files) : [];
  if (!entries.some((entry) => entry.name === pythonFilename)) {
    const source = typeof legacySource === "string" ? legacySource.replace(/\r\n?/g, "\n") : initialPythonSource;
    entries.unshift({ type: "file", name: pythonFilename, source });
  }
  const stub = entries.findIndex((entry) => entry.name === pythonStubFilename);
  const existingStub = Array.isArray(files) ? files.find((entry) => entry?.name === pythonStubFilename) : undefined;
  if (stub === -1 || (entries[stub].type === "file" && existingStub?.generated === true)) {
    const generated = { type: "file", name: pythonStubFilename, source: buildPythonStub(), generated: true };
    if (stub === -1) entries.push(generated);
    else entries[stub] = generated;
  }
  return entries;
}

export { canChangePythonEntry, changePythonEntry, createPythonEntry, getPythonFile, updatePythonFile } from "./projectFiles.js";
