import { signal } from "@preact/signals";
import { guard, listen } from "./domainBus.js";
import functionsModel from "./models/FunctionsModel.js";

export const canUndo = signal(false);

let previous = null;
let pending = null;

guard((command) => {
  if (command.cause !== "user") return;
  pending = JSON.parse(JSON.stringify(functionsModel.snapshot()));
});

listen((fact) => {
  if (fact.cause !== "user") return;
  previous = pending;
  pending = null;
  canUndo.value = true;
});

export function resetUndo() {
  previous = null;
  pending = null;
  canUndo.value = false;
}

export function undo() {
  if (!previous) return;
  const state = previous;
  previous = null;
  pending = null;
  canUndo.value = false;
  functionsModel.revert(state);
}
