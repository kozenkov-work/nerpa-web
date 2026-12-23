import { BLOCKS_CODE } from "../../core/consts/projectTypes.js";
import { buildProgram } from "../../core/programBuilder.js";
import { createDiagnostic } from "../../core/diagnostics.js";
import { publishDiagnostic } from "../../pages/BlocksEditor/reportError.js";
import { dispatch } from "../../pages/BlocksEditor/domainBus.js";
import { applyBlocks } from "./blockRegistry.js";
import { normalizeFunctions } from "./normalize.js";
import { variableDraft } from "./variableDraft.js";

export function blockProjects({ projects, currentId, currentProject, persist }) {
  return {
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
}
