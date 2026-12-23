import { readProjectFolder, syncProjectFolder } from "./files.js";
import { mergeProjectFiles } from "./merge.js";
import { rememberProjectFolder } from "./store.js";

export async function synchronizeFolder(id, connected, current, isCurrent) {
  const disk = await readProjectFolder(connected.folder);
  if (!isCurrent()) return false;
  const snapshot = current.current.snapshot();
  const desired = mergeProjectFiles(connected.previous, snapshot, disk);
  await syncProjectFolder(connected.folder, disk, desired);
  if (!isCurrent()) return false;
  const latest = current.current.snapshot();
  const merged = mergeProjectFiles(snapshot, latest, desired);
  current.current.applyFiles(merged);
  await rememberProjectFolder(id, { folder: connected.folder, previous: desired });
  connected.previous = desired;
  return true;
}
