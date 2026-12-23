import { getBlockDefinition } from "../../core/data/blocks/index.js";
import { BLOCKS_CODE, PYTHON_CODE } from "../../core/consts/projectTypes.js";
import { valueTypes } from "../../core/consts/valueTypes.js";
import { validPythonFiles } from "../../core/python/source.js";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isId(value) {
  return typeof value === "string" && /^[\w-]+$/.test(value) && !Object.hasOwn(Object.prototype, value);
}

function validPorts(ports, link, peer, shape) {
  return isRecord(ports) && Object.entries(ports).every(([id, port]) => {
    if (!isId(id) || !isRecord(port) || (port.type !== "flow" && !(shape?.[id]?.type === "T" && port.type === "T") && !Object.hasOwn(valueTypes, port.type))) return false;
    const edge = port[link];
    return edge == null || (isRecord(edge) && isId(edge.id) && isId(edge[peer]));
  });
}

function validBlockPorts(block) {
  const definition = getBlockDefinition(block.type);
  const shape = definition?.generics && (definition.sockets?.(undefined, block) ?? definition);
  return validPorts(block.inputs, "source", "output", shape?.inputs)
    && validPorts(block.outputs, "target", "input", shape?.outputs);
}

function validImportedFunction(fn) {
  if (!isRecord(fn) || !isId(fn.id) || typeof fn.name !== "string") return false;
  if (!validPorts(fn.inputs ?? {}, "source", "output") || !validPorts(fn.outputs ?? {}, "target", "input")) return false;
  const blocks = fn.blocks ?? {};
  const positions = fn.positions ?? {};
  return isRecord(blocks) && isRecord(positions) && Object.entries(blocks).every(([id, block]) => (
    isId(id) && isRecord(block) && typeof block.type === "string"
    && (block.name == null || typeof block.name === "string")
    && validBlockPorts(block)
    && Number.isFinite(positions[id]?.x) && Number.isFinite(positions[id]?.y)
  ));
}

function validImportedProject(project) {
  if (!isRecord(project) || typeof project.name !== "string" || !project.name.trim()) return false;
  const type = project.type ?? BLOCKS_CODE;
  if (type === PYTHON_CODE) {
    return Object.hasOwn(project, "files") ? validPythonFiles(project.files) : typeof project.source === "string";
  }
  if (type !== BLOCKS_CODE) return false;
  const { functions, variables = [] } = project;
  return Array.isArray(functions) && functions.every(validImportedFunction)
    && new Set(functions.map((fn) => fn.id)).size === functions.length
    && Array.isArray(variables) && variables.every((variable) => (
      isRecord(variable) && isId(variable.id) && typeof variable.name === "string"
      && Object.hasOwn(valueTypes, variable.type)
    ))
    && new Set(variables.map((variable) => variable.id)).size === variables.length;
}

export function readProjectImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!validImportedProject(data)) return null;

  const type = data.type ?? BLOCKS_CODE;
  const content = type === PYTHON_CODE
    ? { files: data.files, source: data.source }
    : {
      activeId: data.activeId,
      variables: data.variables,
      functions: data.functions.map((fn) => ({ ...fn, positions: fn.positions ?? {} })),
    };
  return { name: data.name.trim(), type, content };
}
