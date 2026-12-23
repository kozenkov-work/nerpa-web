import { initialPythonSource, pythonFilename } from "@/core/python/source.js";

export function sameEntry(left, right) {
  if (!left || !right) return left === right;
  if (left.type !== right.type) return false;
  return left.type === "file" ? left.source === right.source : sameTree(left.children, right.children);
}

export function sameTree(left, right) {
  if (left.length !== right.length) return false;
  const byName = new Map(right.map((entry) => [entry.name, entry]));
  return left.every((entry) => sameEntry(entry, byName.get(entry.name)));
}

export function mergeProjectFiles(previous, local, disk, parent = []) {
  const baselines = new Map((previous ?? []).map((entry) => [entry.name, entry]));
  const browser = new Map(local.map((entry) => [entry.name, entry]));
  const folder = new Map(disk.map((entry) => [entry.name, entry]));
  const result = [];
  for (const name of new Set([...browser.keys(), ...folder.keys()])) {
    const path = [...parent, name];
    const before = baselines.get(name);
    const here = browser.get(name);
    const there = folder.get(name);
    let entry;
    if (sameEntry(here, there)) entry = here;
    else if (!parent.length && name === pythonFilename && !there) entry = here;
    else if (!previous && !parent.length && there?.type === "file"
      && (here?.generated || (name === pythonFilename && here?.source === initialPythonSource))) entry = there;
    else if (sameEntry(before, here)) entry = there;
    else if (sameEntry(before, there)) entry = here;
    else if (here?.type === "directory" && there?.type === "directory") {
      entry = { ...here, children: mergeProjectFiles(before?.children, here.children, there.children, path) };
    } else {
      throw new Error(`Конфликт в «${path.join("/")}». Обе версии сохранены.`);
    }
    if (entry) result.push(entry);
  }
  return result;
}
