import { createModel, signal } from "@preact/signals";
import { BLOCKS_CODE, projectTypes } from "../core/consts/projectTypes.js";
import { withInitialBoundaries } from "../core/data/blocks/signature.js";
import { blockProjects } from "./projects/blockProjects.js";
import { readProjectImport } from "./projects/importProject.js";
import { normalizeProject } from "./projects/normalize.js";
import { pythonProjects } from "./projects/pythonProjects.js";

export { variableDraft } from "./projects/variableDraft.js";

const STORAGE_KEY = "projects";

function newProject(metadata) {
  const project = normalizeProject(metadata);
  if (project.type !== BLOCKS_CODE) return project;
  return { ...project, functions: project.functions.map(withInitialBoundaries) };
}

// Delete
function seed() {
  return [
    { id: "6f1c0a2e-4b7d-4e1a-9c33-1a8e5d0b7f21", name: "Светодиод" },
    { id: "b3e91d44-8a26-4f0c-a7d5-2c6b9e14f803", name: "Термометр" },
  ].map(newProject);
}

const ProjectsModel = createModel((storage) => {
  //TODO: make one projects repository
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
    ...blockProjects({ projects, currentId, currentProject, persist }),
    ...pythonProjects({ projects, persist }),
    create(name, type = BLOCKS_CODE, practice) {
      const title = name.trim();
      if (!title || !Object.hasOwn(projectTypes, type)) return;
      const project = newProject({ id: crypto.randomUUID(), name: availableName(title), type, ...(practice && { practice }) });
      persist([...projects.value, project]);
      return project;
    },
    importProject(text) {
      const imported = readProjectImport(text);
      if (!imported) return null;
      const { name, type, content } = imported;
      const project = normalizeProject({ id: crypto.randomUUID(), name: availableName(name), type, ...content });
      persist([...projects.value, project]);
      return project;
    },
    removeProject(id) {
      const next = projects.value.filter((project) => project.id !== id);
      if (next.length === projects.value.length) return false;
      persist(next);
      if (currentId.value === id) currentId.value = null;
      return true;
    },
    renameProject(id, name) {
      const title = name.trim();
      const project = projects.value.find((item) => item.id === id);
      if (!project || !title) return false;
      if (title === project.name) return true;
      if (projects.value.some((item) => item.name === title)) return false;
      persist(projects.value.map((item) => item.id === id ? { ...item, name: title } : item));
      return true;
    },
  };
});

const projectsModel = new ProjectsModel(typeof window !== "undefined" ? window.localStorage : undefined);

export default projectsModel;
