import { variableTypes } from "./consts/valueTypes.js";
import { getBlockDefinition } from "./data/blocks/index.js";

export function blockShape(type, fn, block) {
  const definition = getBlockDefinition(type);
  return definition?.sockets ? { ...definition, ...definition.sockets(fn, block) } : definition;
}

export function portName(shape, side, name) {
  return shape?.[side]?.[name]?.label || name;
}

export function diagnosticLocation(fn, blockId, block, { side, port } = {}) {
  const location = [{ kind: "function", id: fn.id, label: fn.name || fn.id }];
  if (!block) return location;

  const shape = blockShape(block.type, fn, block);
  location.push({ kind: "block", id: blockId, label: shape?.label || block.type });
  if (port !== undefined) {
    location.push({ kind: side === "inputs" ? "input" : "output", id: port, label: portName(shape, side, port) });
  }
  return location;
}

export function createDiagnostic(code, message, location = []) {
  return { error: { code, message }, location };
}

export function inputTypeMismatch(expected, actual) {
  const typeName = (type) => variableTypes[type] || (type === "flow" ? "Поток" : type);
  return `Несовместимые типы: ожидается «${typeName(expected)}», получен «${typeName(actual)}».`;
}

export class ProgramValidationError extends Error {
  constructor(diagnostics) {
    super(diagnostics.map(({ error, location }) => {
      const path = location.map(({ label }) => label).join(" → ");
      return path ? `${error.message} (${path})` : error.message;
    }).join("\n"));
    this.name = "ProgramValidationError";
    this.diagnostics = diagnostics;
  }
}
