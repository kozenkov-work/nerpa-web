import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import { blockColors } from "../../../core/data/colors.js";
import { blocks, categories } from "../../../core/data/blocks/index.js";
import { prepareBlocks } from "../../../core/data/blocks/prepareBlocks.js";
import { defaultResult, syncFunctionBlocks } from "../../../core/data/blocks/signature.js";
import { variableCategory } from "../../../core/data/blocks/variableCategory.js";
import { valueTypes } from "../../../core/consts/valueTypes.js";
import { buildProgram } from "../../../core/programBuilder.js";
import { createDiagnostic } from "../../../core/diagnostics.js";
import { publishDiagnostic } from "../reportError.js";

const STORAGE_KEY = "projects";

const builtins = [
  ["setup", "Инициализация"],
  ["loop", "Цикл"],
];

function returnSocket(outputs) {
  const [key, socket] = Object.entries(outputs || {}).find(([, socket]) => socket.type !== "flow") || [];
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
      .map((fn) => ({
        ...fn,
        inputs: Object.fromEntries(Object.entries(fn.inputs || {}).filter(([, socket]) => socket.type !== "flow")),
        outputs: returnSocket(fn.outputs),
      })),
  ].map((fn) => ({ ...fn, blocks: syncFunctionBlocks(fn) }));
}

function normalizeProject(project) {
  const functions = normalizeFunctions(project.functions);
  const activeId = functions.some((fn) => fn.id === project.activeId)
    ? project.activeId
    : "setup";
  return { ...project, functions, activeId, variables: project.variables || [] };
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
      build: ({ block, linesBuilder, lineBuilder }) => {
        const argLines = Object.keys(fn.inputs)
          .filter((name) => fn.inputs[name].type !== "flow")
          .flatMap((name) => linesBuilder(block.inputs[name].source));

        return [...argLines, lineBuilder().instruction("CALL").labelArg(fn.id).line];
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

  persist(projects.value);

  return {
    projects,
    currentId,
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
    create(name) {
      const title = name.trim();
      if (!title) return;
      const project = normalizeProject({ id: crypto.randomUUID(), name: title });
      persist([...projects.value, project]);
      return project;
    },
    createVariable(projectId, name, type) {
      const project = projects.value.find((item) => item.id === projectId);
      const title = name.trim();
      if (!project || !title || !Object.hasOwn(valueTypes, type)) return;
      if (project.variables.some((variable) => variable.name === title)) return;

      const variable = { id: crypto.randomUUID(), name: title, type };
      const variables = [...project.variables, variable];
      if (projectId === currentId.value) applyBlocks(project.functions, variables);
      persist(projects.value.map((item) => item.id === projectId ? { ...item, variables } : item));
      return variable;
    },
    open(id) {
      const project = projects.value.find((item) => item.id === id);
      if (!project) return null;
      currentId.value = id;
      applyBlocks(project.functions, project.variables);
      return project;
    },
    save(snapshot) {
      const project = currentProject();
      if (!project || !snapshot) return;
      const functions = normalizeFunctions(snapshot.functions);
      const activeId = functions.some((fn) => fn.id === snapshot.activeId) ? snapshot.activeId : "setup";
      applyBlocks(functions, project.variables);
      persist(projects.value.map((item) => item.id === project.id ? { ...item, activeId, functions } : item));
    },
  };
});

const projectsModel = new ProjectsModel(typeof window !== "undefined" ? window.localStorage : undefined);

export default projectsModel;
