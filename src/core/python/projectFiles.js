import { pythonFilename, validEntryName } from "./fileNames.js";

export function createPythonEntry(entries, parent, name, type) {
  const label = name.trim();
  if (!validEntryName(label) || (type !== "file" && type !== "directory")) {
    return { error: "Введите имя без разделителей пути." };
  }
  const filename = type === "file" && !label.endsWith(".py") ? `${label}.py` : label;
  const entry = type === "file"
    ? { name: filename, type, source: "" }
    : { name: filename, type, children: [] };

  return editPythonDirectory(entries, parent, (children) => {
    if (children.some((child) => child.name === filename)) return { error: "Это имя уже занято." };
    return { files: [...children, entry], entry };
  });
}

function editPythonDirectory(entries, [part, ...rest], edit) {
  if (part === undefined) return edit(entries);
  const index = entries.findIndex((entry) => entry.name === part && entry.type === "directory");
  if (index === -1) return { error: "Папка не найдена." };
  const entry = entries[index];
  const result = editPythonDirectory(entry.children, rest, edit);
  if (!result.files) return result;
  const files = entries.slice();
  files[index] = { ...entry, children: result.files };
  return { ...result, files };
}

export function canChangePythonEntry(path, entry) {
  return !entry.generated && !(path.length === 1 && path[0] === pythonFilename);
}

export function changePythonEntry(entries, path, nextName) {
  const parent = path.slice(0, -1);
  const previousName = path.at(-1);
  return editPythonDirectory(entries, parent, (children) => {
    const index = children.findIndex((entry) => entry.name === previousName);
    if (index === -1) return { error: "Файл или папка не найдены." };
    const entry = children[index];
    if (!canChangePythonEntry(path, entry)) return { error: "Этот файл защищён." };
    if (nextName === undefined) {
      return { files: children.filter((_, position) => position !== index) };
    }

    const name = nextName.trim();
    if (!validEntryName(name)) return { error: "Введите имя без разделителей пути." };
    if (name === previousName) return {};
    if (children.some((child) => child.name === name)) return { error: "Это имя уже занято." };
    const files = children.slice();
    files[index] = { ...entry, name };
    return { files, path: [...parent, name] };
  });
}

export function getPythonFile(entries, [name, ...rest]) {
  const entry = entries.find((item) => item.name === name);
  if (!rest.length) return entry?.type === "file" ? entry : undefined;
  if (entry?.type === "directory") return getPythonFile(entry.children, rest);
}

export function updatePythonFile(entries, [name, ...rest], source) {
  const index = entries.findIndex((entry) => entry.name === name);
  if (index === -1) return entries;
  const entry = entries[index];
  if (!rest.length) {
    if (entry.type !== "file" || entry.generated || entry.source === source) return entries;
    const updated = entries.slice();
    updated[index] = { ...entry, source };
    return updated;
  }
  if (entry.type !== "directory") return entries;
  const children = updatePythonFile(entry.children, rest, source);
  if (children === entry.children) return entries;
  const updated = entries.slice();
  updated[index] = { ...entry, children };
  return updated;
}
