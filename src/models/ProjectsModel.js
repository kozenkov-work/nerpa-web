import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import { blockColors } from "../core/data/colors.js";
import { blocks, categories } from "../core/data/blocks/index.js";
import { prepareBlocks } from "../core/data/blocks/prepareBlocks.js";
import { defaultResult, hasFunctionFlow, flowInput, flowOutput, syncFunctionBlocks } from "../core/data/blocks/signature.js";
import { variableCategory } from "../core/data/blocks/variableCategory.js";
import { valueTypes } from "../core/consts/valueTypes.js";
import { buildProgram } from "../core/programBuilder.js";
import { createDiagnostic } from "../core/diagnostics.js";
import { publishDiagnostic } from "../pages/BlocksEditor/reportError.js";
import { dispatch } from "../pages/BlocksEditor/domainBus.js";
import { BLOCKS_CODE, PYTHON_CODE, projectTypes } from "../core/consts/projectTypes.js";
import { initialPythonSource } from "../core/python/source.js";

const STORAGE_KEY = "projects";

export function variableDraft(variables, name, type, id) {
  const title = name.trim();
  if (!title || !Object.hasOwn(valueTypes, type)) return;
  if (variables.some((variable) => variable.id !== id && variable.name === title)) return;
  return { name: title, type };
}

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

function normalizeFunctions(functions = []) {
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

function normalizeProject(project) {
  const type = project.type ?? BLOCKS_CODE;
  if (type === PYTHON_CODE) {
    const source = typeof project.source === "string" ? project.source.replace(/\r\n?/g, "\n") : initialPythonSource;
    return { ...project, type, source };
  }
  if (type !== BLOCKS_CODE) return project;
  const functions = normalizeFunctions(project.functions);
  const activeId = functions.some((fn) => fn.id === project.activeId)
    ? project.activeId
    : "setup";
  return { ...project, type, functions, activeId, variables: project.variables || [] };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isId(value) {
  return typeof value === "string" && /^[\w-]+$/.test(value) && !Object.hasOwn(Object.prototype, value);
}

function validPorts(ports, link, peer) {
  return isRecord(ports) && Object.entries(ports).every(([id, port]) => {
    if (!isId(id) || !isRecord(port) || (port.type !== "flow" && !Object.hasOwn(valueTypes, port.type))) return false;
    const edge = port[link];
    return edge == null || (isRecord(edge) && isId(edge.id) && isId(edge[peer]));
  });
}

function validImportedFunction(fn) {
  if (!isRecord(fn) || !isId(fn.id) || typeof fn.name !== "string") return false;
  if (!validPorts(fn.inputs ?? {}, "source", "output") || !validPorts(fn.outputs ?? {}, "target", "input")) return false;
  const blocks = fn.blocks ?? {};
  const positions = fn.positions ?? {};
  return isRecord(blocks) && isRecord(positions) && Object.entries(blocks).every(([id, block]) => (
    isId(id) && isRecord(block) && typeof block.type === "string"
    && (block.name == null || typeof block.name === "string")
    && validPorts(block.inputs, "source", "output") && validPorts(block.outputs, "target", "input")
    && Number.isFinite(positions[id]?.x) && Number.isFinite(positions[id]?.y)
  ));
}

function validImportedProject(project) {
  if (!isRecord(project) || typeof project.name !== "string" || !project.name.trim()) return false;
  const type = project.type ?? BLOCKS_CODE;
  if (type === PYTHON_CODE) return typeof project.source === "string";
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

function applyBlocks(functions, variables) {
  const next = prepareBlocks({ ...categories, variables: variableCategory(variables) });
  for (const fn of functions) {
    if (fn.fixed) continue;
    next[`my-${fn.id}`] = {
      label: fn.name,
      color: blockColors.custom,
      inputs: fn.inputs,
      outputs: fn.outputs,
      build: ({ block, linesBuilder, lineBuilder, source, callResults }) => {
        const withFlow = hasFunctionFlow(fn);
        const resultSlot = callResults.get(source.id);
        if (withFlow && source.output !== undefined) {
          return [lineBuilder().instruction("GET").arg(resultSlot).line];
        }
        const argLines = Object.keys(fn.inputs)
          .filter((name) => fn.inputs[name].type !== "flow")
          .flatMap((name) => linesBuilder(block.inputs[name].source));

        const call = lineBuilder().instruction("CALL").labelArg(fn.id).line;
        if (!withFlow) return [...argLines, call];
        const result = resultSlot === undefined
          ? lineBuilder().instruction("POP").line
          : lineBuilder().instruction("SET").arg(resultSlot).line;
        return [...argLines, call, result, ...linesBuilder(block.outputs.next.target.id)];
      },
    };
  }
  for (const key of Object.keys(blocks)) delete blocks[key];
  Object.assign(blocks, next);
}

function seed() {
  return [
    { id: "6f1c0a2e-4b7d-4e1a-9c33-1a8e5d0b7f21", name: "Светодиод" },
    { id: "b3e91d44-8a26-4f0c-a7d5-2c6b9e14f803", name: "Термометр" },
  ].map((project) => normalizeProject({ ...project, activeId: "setup", functions: [] }));
}

const ProjectsModel = createModel((storage) => {
  const stored = storage?.getItem(STORAGE_KEY);
  const projects = signal((stored ? JSON.parse(stored) : seed()).map(normalizeProject));
  const currentId = signal(null);
  const currentProject = () => projects.value.find((project) => project.id === currentId.value);

  function persist(next) {
    storage?.setItem(STORAGE_KEY, JSON.stringify(next));
    projects.value = next;
  }

  function availableName(title) {
    const names = new Set(projects.value.map((project) => project.name));
    if (!names.has(title)) return title;

    const base = title.replace(/ \([1-9]\d*\)$/, "");
    let index = 1;
    while (names.has(`${base} (${index})`)) index++;
    return `${base} (${index})`;
  }

  persist(projects.value);

  return {
    projects,
    currentId,
    currentVariables() {
      return currentProject()?.variables;
    },
    fill(functions) {
      applyBlocks(functions, currentProject()?.variables || []);
    },
    build(functions) {
      try {
        return buildProgram(functions, currentProject()?.variables);
      } catch (error) {
        for (const diagnostic of error.diagnostics || [createDiagnostic("build-failed", error.message)]) {
          publishDiagnostic(currentId.value, "build", diagnostic);
        }
        throw error;
      }
    },
    create(name, type = BLOCKS_CODE) {
      const title = name.trim();
      if (!title || !Object.hasOwn(projectTypes, type)) return;
      const project = normalizeProject({ id: crypto.randomUUID(), name: availableName(title), type });
      persist([...projects.value, project]);
      return project;
    },
    importProject(text) {
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return null;
      }
      if (!validImportedProject(data)) return null;

      const type = data.type ?? BLOCKS_CODE;
      const content = type === PYTHON_CODE
        ? { source: data.source }
        : {
          activeId: data.activeId,
          variables: data.variables,
          functions: data.functions.map((fn) => ({ ...fn, positions: fn.positions ?? {} })),
        };
      const project = normalizeProject({
        id: crypto.randomUUID(),
        name: availableName(data.name.trim()),
        type,
        ...content,
      });
      persist([...projects.value, project]);
      return project;
    },
    createVariable(projectId, name, type, cause = "user") {
      const result = dispatch({ type: "variable:create", cause, projectId, name, variableType: type }, () => {
        const project = projects.value.find((item) => item.id === projectId);
        if (!project) return null;
        const draft = variableDraft(project.variables, name, type);
        if (!draft) return null;

        const variable = { id: crypto.randomUUID(), ...draft };
        const variables = [...project.variables, variable];
        if (projectId === currentId.value) applyBlocks(project.functions, variables);
        persist(projects.value.map((item) => item.id === projectId ? { ...item, variables } : item));
        return { type: "variable:created", cause, projectId, variable };
      });
      return result.fact?.variable;
    },
    open(id) {
      const project = projects.value.find((item) => item.id === id);
      if (project?.type !== BLOCKS_CODE) return null;
      currentId.value = id;
      applyBlocks(project.functions, project.variables);
      return project;
    },
    savePythonSource(id, source) {
      const project = projects.value.find((item) => item.id === id);
      if (project?.type !== PYTHON_CODE || project.source === source) return;
      persist(projects.value.map((item) => item.id === id ? { ...item, source } : item));
    },
    save(snapshot) {
      const project = currentProject();
      if (!project || !snapshot) return;
      const functions = normalizeFunctions(snapshot.functions);
      const activeId = functions.some((fn) => fn.id === snapshot.activeId) ? snapshot.activeId : "setup";
      const variables = snapshot.variables ?? project.variables;
      const updated = { ...project, activeId, functions, variables };
      applyBlocks(functions, variables);
      persist(projects.value.map((item) => item.id === project.id ? updated : item));
      return updated;
    },
  };
});

const projectsModel = new ProjectsModel(typeof window !== "undefined" ? window.localStorage : undefined);

export default projectsModel;
