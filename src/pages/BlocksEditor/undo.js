import { signal } from "@preact/signals";
import { guard, listen } from "./domainBus.js";
import functionsModel from "./models/FunctionsModel.js";
import projectsModel from "../../models/ProjectsModel.js";

export const canUndo = signal(false);

const STORAGE_KEY = "nerpa:undo";
const MAX_ENTRIES = 500;
const MAX_STORAGE_LENGTH = 500_000;

let history = readHistory();
let pending = null;

function readHistory() {
  try {
    const entries = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(entries)
      ? entries.filter((entry) => typeof entry?.projectId === "string" && Array.isArray(entry.state?.functions))
      : [];
  } catch {
    return [];
  }
}

function persistHistory() {
  try {
    let stored = JSON.stringify(history);
    if (stored.length > MAX_STORAGE_LENGTH) {
      let first = history.length;
      let length = 2;
      while (first > 0) {
        length += JSON.stringify(history[first - 1]).length + 1;
        if (length > MAX_STORAGE_LENGTH) break;
        first--;
      }
      stored = JSON.stringify(history.slice(first));
    }
    globalThis.localStorage?.setItem(STORAGE_KEY, stored);
  } catch {
    // Keep undo usable in memory when storage is full or unavailable.
    try {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // Storage can also reject removal.
    }
  }
}

function isUserEdit(message, projectId) {
  return projectId && message.cause === "user" && message.type !== "editor:error"
    && (message.projectId == null || message.projectId === projectId);
}

guard((command) => {
  pending = null;
  const projectId = projectsModel.currentId.value;
  if (!isUserEdit(command, projectId)) return;
  pending = { projectId, state: JSON.parse(JSON.stringify(functionsModel.snapshot())) };
});

listen((fact) => {
  if (!pending || !isUserEdit(fact, pending.projectId)) return;
  history.push(pending);
  if (history.length > MAX_ENTRIES) history.shift();
  pending = null;
  persistHistory();
  canUndo.value = true;
});

export function loadUndo(projectId) {
  pending = null;
  canUndo.value = history.some((entry) => entry.projectId === projectId);
}

export function clearProjectUndo(projectId) {
  history = history.filter((entry) => entry.projectId !== projectId);
  if (pending?.projectId === projectId) pending = null;
  persistHistory();
  loadUndo(projectsModel.currentId.value);
}

export function undo() {
  const projectId = projectsModel.currentId.value;
  const index = history.findLastIndex((entry) => entry.projectId === projectId);
  if (index === -1 || !functionsModel.revert(history[index].state).ok) return;
  history.splice(index, 1);
  persistHistory();
  loadUndo(projectId);
}
