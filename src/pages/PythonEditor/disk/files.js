import { sameEntry } from "./merge.js";

const ignoredDirectories = new Set([".git", ".venv", "__pycache__"]);

export async function readProjectFolder(folder) {
  const files = [];
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for await (const entry of folder.values()) {
    if (entry.kind === "directory") {
      if (!ignoredDirectories.has(entry.name)) {
        files.push({ type: "directory", name: entry.name, children: await readProjectFolder(entry) });
      }
      continue;
    }
    const bytes = await (await entry.getFile()).arrayBuffer();
    let source;
    try {
      source = decoder.decode(bytes);
    } catch (error) {
      if (error instanceof TypeError) continue;
      throw error;
    }
    if (!source.includes("\0")) {
      files.push({ type: "file", name: entry.name, source: source.replace(/\r\n?/g, "\n") });
    }
  }
  return files;
}

async function currentFile(folder, name) {
  try {
    return await (await folder.getFileHandle(name)).getFile();
  } catch (error) {
    if (error.name !== "NotFoundError") throw error;
    return null;
  }
}

async function requireExpectedFile(folder, name, expected) {
  const file = await currentFile(folder, name);
  if (Boolean(file) !== Boolean(expected) || (file && (await file.text()).replace(/\r\n?/g, "\n") !== expected.source)) {
    throw new Error(`«${name}» изменился на диске. Синхронизация приостановлена.`);
  }
}

async function removeDiskEntry(folder, entry) {
  if (entry.type === "directory") {
    const child = await folder.getDirectoryHandle(entry.name);
    await syncProjectFolder(child, entry.children, []);
  } else {
    await requireExpectedFile(folder, entry.name, entry);
  }
  await folder.removeEntry(entry.name);
}

export async function syncProjectFolder(folder, disk, desired) {
  const before = new Map(disk.map((entry) => [entry.name, entry]));
  for (const entry of desired) {
    let existing = before.get(entry.name);
    before.delete(entry.name);
    if (sameEntry(existing, entry)) continue;
    if (existing && existing.type !== entry.type) {
      await removeDiskEntry(folder, existing);
      existing = undefined;
    }
    if (entry.type === "directory") {
      const child = await folder.getDirectoryHandle(entry.name, { create: true });
      await syncProjectFolder(child, existing?.children ?? [], entry.children);
    } else {
      await requireExpectedFile(folder, entry.name, existing);
      const handle = await folder.getFileHandle(entry.name, { create: true });
      const output = await handle.createWritable();
      try {
        await output.write(entry.source);
        await output.close();
      } catch (error) {
        await output.abort().catch(() => {});
        throw error;
      }
    }
  }

  for (const entry of before.values()) {
    await removeDiskEntry(folder, entry);
  }
}
