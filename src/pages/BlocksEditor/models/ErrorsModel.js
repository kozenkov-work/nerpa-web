import { signal } from "@preact/signals";

const history = signal(new Map());
const active = signal([]);
const empty = [];

export function addError(error) {
  const entry = { ...error, id: crypto.randomUUID(), time: new Date() };
  history.value = new Map(history.value).set(error.projectId, [entry, ...getErrors(error.projectId)]);
  active.value = [...active.value, entry];
  return () => { active.value = active.value.filter(({ id }) => id !== entry.id); };
}

export function getErrors(projectId) {
  return history.value.get(projectId) || empty;
}

export function clearErrors(projectId) {
  const next = new Map(history.value);
  if (next.delete(projectId)) history.value = next;
}

export function removeError(projectId, id) {
  const remaining = getErrors(projectId).filter((error) => error.id !== id);
  if (remaining.length) history.value = new Map(history.value).set(projectId, remaining);
  else clearErrors(projectId);
}

export function hasActiveError(projectId, functionId, blockId) {
  return active.value.some(({ projectId: id, location }) => id === projectId
    && location.some((item) => item.kind === "function" && item.id === functionId)
    && (blockId === undefined || location.some((item) => item.kind === "block" && item.id === blockId)));
}
