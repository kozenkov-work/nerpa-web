import { syncVariableBlocks } from "../../../core/data/blocks/variableCategory.js";
import projectsModel, { variableDraft } from "../../../models/ProjectsModel.js";
import { dispatch } from "../domainBus.js";

export function changeVariable(takeSnapshot, writeProject, id, draft) {
  const projectId = projectsModel.currentId.value;
  const action = draft ? "update" : "remove";
  return dispatch({ type: `variable:${action}`, cause: "user", projectId, id, draft }, () => {
    const snapshot = takeSnapshot();
    const variable = snapshot.variables?.find((item) => item.id === id);
    if (!variable) return null;

    let variables;
    let nextFunctions = snapshot.functions;
    if (draft) {
      const next = variableDraft(snapshot.variables, draft.name, draft.type, id);
      if (!next || (next.name === variable.name && next.type === variable.type)) return null;
      variables = snapshot.variables.map((item) => item.id === id ? { ...item, ...next } : item);
      if (next.type !== variable.type) nextFunctions = nextFunctions.map((fn) => syncVariableBlocks(fn, id, next.type));
    } else {
      variables = snapshot.variables.filter((item) => item.id !== id);
      nextFunctions = nextFunctions.map((fn) => syncVariableBlocks(fn, id));
    }

    writeProject(projectsModel.save({ ...snapshot, variables, functions: nextFunctions }));
    return { type: draft ? "variable:updated" : "variable:removed", cause: "user", projectId, id };
  });
}
