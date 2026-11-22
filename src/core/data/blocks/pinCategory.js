import { blockColors } from "../colors.js";
import digitalRead from "./categories/pins/digitalRead.js";
import digitalWrite from "./categories/pins/digitalWrite.js";
import pinMode, { normalizeMode } from "./categories/pins/pinMode.js";

const accessBlocks = {
  digitalRead: namedPinBlock(digitalRead, "Цифровое чтение"),
  digitalWrite: namedPinBlock(digitalWrite, "Цифровая запись"),
  analogRead: namedPinBlock({
    ...digitalRead,
    outputs: { value: { ...digitalRead.outputs.value, type: "number" } },
  }, "Аналоговое чтение", "analog_read"),
  analogWrite: namedPinBlock({
    ...digitalWrite,
    inputs: { ...digitalWrite.inputs, value: { ...digitalWrite.inputs.value, type: "number" } },
  }, "Аналоговая запись", "analog_write"),
};

const actions = {
  read: ["digitalRead", "analogRead"],
  write: ["digitalWrite", "analogWrite"],
};

function namedPinBlock(definition, label, hostCall) {
  const { color, inputs, outputs, build } = definition;
  return {
    label,
    color,
    inputs,
    outputs,
    build: ({ block, pins, ...context }) => {
      const { id } = namedPinReference(block.type);
      return build({ ...context, hostCall, block: { ...block, pin: pins.get(id).number } });
    },
  };
}

export function namedPinReference(type) {
  const match = /^pins-named-(.+)-((?:digital|analog)(Read|Write))$/.exec(type);
  return match ? { id: match[1], action: match[2], direction: match[3].toLowerCase() } : null;
}

export function namedPinDefinition(type) {
  const reference = namedPinReference(type);
  return reference ? accessBlocks[reference.action] : null;
}

export function collectPins(functions) {
  const pins = new Map();
  for (const fn of functions) {
    for (const [id, block] of Object.entries(fn.blocks || {})) {
      if (block.type !== "pins-pinMode") continue;
      pins.set(id, {
        name: (block.name ?? "").trim(),
        number: Number(block.pin) || 0,
        direction: normalizeMode(block.mode) === 1 ? "write" : "read",
      });
    }
  }
  return pins;
}

export function pinCategory(pins) {
  const category = {
    isCategory: true,
    label: "Пины",
    color: blockColors.pin,
    pinMode,
    read: { isCategory: true, label: "Для чтения", color: blockColors.pin },
    write: { isCategory: true, label: "Для записи", color: blockColors.pin },
  };
  for (const [id, pin] of pins) {
    if (!pin.name) continue;
    for (const action of actions[pin.direction]) {
      category[pin.direction][`${id}-${action}`] = { blockType: `pins-named-${id}-${action}` };
    }
  }
  return category;
}
