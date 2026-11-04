import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import { blockColors } from "@/core/data/colors";
import { blocks, categories } from "@/core/data/blocks";
import { prepareBlocks } from "@/core/data/blocks/prepareBlocks";
import { buildProgram } from "@/core/programBuilder";

const STORAGE_KEY = "projects";

const builtins = [
  ["setup", "Инициализация"],
  ["loop", "Цикл"],
];

function normalizeFunctions(functions = []) {
  const fixed = builtins.map(([id, name]) => {
    const existing = functions.find((fn) => fn.id === id);
    return {
      id,
      name,
      fixed: true,
      inputs: existing?.inputs || {},
      outputs: existing?.outputs || {},
      blocks: existing?.blocks || {},
      positions: existing?.positions || {},
    };
  });
  return [
    ...fixed,
    ...functions.filter((fn) => !builtins.some(([id]) => id === fn.id)),
  ];
}

function normalizeProject(project) {
  const functions = normalizeFunctions(project.functions);
  const activeId = functions.some((fn) => fn.id === project.activeId)
    ? project.activeId
    : "setup";
  return { ...project, functions, activeId };
}

function applyBlocks(functions) {
  const next = prepareBlocks(categories);
  for (const fn of functions) {
    if (fn.fixed) continue;
    next[`my-${fn.id}`] = {
      label: fn.name,
      color: blockColors.custom,
      inputs: fn.inputs,
      outputs: fn.outputs,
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

const ProjectsModel = createModel(() => {
  const stored = localStorage.getItem(STORAGE_KEY);
  const projects = signal((stored ? JSON.parse(stored) : seed()).map(normalizeProject));
  const currentId = signal(null);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.value));

  return {
    projects,
    currentId,
    fill(functions) {
      applyBlocks(functions);
    },
    build(functions) {
      return buildProgram(functions);
    },
    open(id) {
      const project = projects.value.find((item) => item.id === id);
      if (!project) return null;
      currentId.value = id;
      applyBlocks(project.functions);
      return project;
    },
    save(snapshot) {
      if (!currentId.value || !snapshot) return;
      const functions = normalizeFunctions(snapshot.functions);
      projects.value = projects.value.map((project) =>
        project.id === currentId.value
          ? {
              ...project,
              activeId: functions.some((fn) => fn.id === snapshot.activeId)
                ? snapshot.activeId
                : "setup",
              functions,
            }
          : project,
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.value));
      applyBlocks(functions);
    },
  };
});

const projectsModel = new ProjectsModel();

export default projectsModel;
