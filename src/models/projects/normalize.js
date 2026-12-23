import { BLOCKS_CODE, PYTHON_CODE } from "../../core/consts/projectTypes.js";
import { defaultResult, hasFunctionFlow, flowInput, flowOutput, syncFunctionBlocks } from "../../core/data/blocks/signature.js";
import { normalizePythonFiles } from "../../core/python/source.js";

const builtins = [
  ["setup", "Инициализация"],
  ["loop", "Цикл"],
];

function returnSocket(outputs, required) {
  const [key, socket] = Object.entries(outputs || {}).find(([, socket]) => socket.type !== "flow") || [];
  if (!socket && !required) return {};
  return {
    [key || "result"]: {
      label: socket?.label || defaultResult.label,
      type: socket?.type || defaultResult.type,
    },
  };
}

export function normalizeFunctions(functions = []) {
  const fixed = builtins.map(([id, name]) => {
    const existing = functions.find((fn) => fn.id === id);
    return {
      id,
      name,
      fixed: true,
      inputs: { next: { label: "След", type: "flow" } },
      outputs: { prev: { label: "Пред", type: "flow" } },
      blocks: existing?.blocks || {},
      positions: existing?.positions || {},
    };
  });
  return [
    ...fixed,
    ...functions
      .filter((fn) => !builtins.some(([id]) => id === fn.id))
      .map((fn) => {
        const withFlow = hasFunctionFlow(fn);
        const inputs = Object.fromEntries(Object.entries(fn.inputs || {}).filter(([, socket]) => socket.type !== "flow"));
        const outputs = returnSocket(fn.outputs, !withFlow);
        if (withFlow) {
          inputs.prev = flowInput;
          outputs.next = flowOutput;
        }
        return { ...fn, inputs, outputs };
      }),
  ].map((fn) => ({ ...fn, blocks: syncFunctionBlocks(fn) }));
}

export function normalizeProject(project) {
  const type = project.type ?? BLOCKS_CODE;
  if (type === PYTHON_CODE) {
    const { source, files, ...metadata } = project;
    return { ...metadata, type, files: normalizePythonFiles(files, source) };
  }
  if (type !== BLOCKS_CODE) return project;
  const functions = normalizeFunctions(project.functions);
  const activeId = functions.some((fn) => fn.id === project.activeId)
    ? project.activeId
    : "setup";
  return { ...project, type, functions, activeId, variables: project.variables || [] };
}
