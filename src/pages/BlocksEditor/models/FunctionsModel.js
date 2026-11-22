import { computed, createModel, signal } from "@preact/signals";
import { collectPins } from "../../../core/data/blocks/pinCategory.js";
import { defaultResult, flowInput, flowOutput, setSignature } from "../../../core/data/blocks/signature.js";
import { syncVariableBlocks } from "../../../core/data/blocks/variableCategory.js";
import blocksModel from "./BlocksModel.js";
import projectsModel, { variableDraft } from "../../../models/ProjectsModel.js";
import { dispatch } from "../domainBus.js";

const FunctionsModel = createModel(() => {
  const functions = signal([]);
  const activeId = signal(null);
  const pins = computed(() => {
    const current = activeId.value;
    const blocks = blocksModel.blocks.value;
    return collectPins(functions.value.map((fn) =>
      fn.id === current ? { ...fn, blocks } : fn,
    ));
  });

  function takeSnapshot() {
    const saved = JSON.parse(blocksModel.save());
    return {
      activeId: activeId.value,
      variables: projectsModel.currentVariables(),
      functions: functions.value.map((fn) =>
        fn.id === activeId.value
          ? { ...fn, blocks: saved.blocks, positions: saved.positions }
          : fn,
      ),
    };
  }

  function applySelect(id) {
    const next = functions.value.find((fn) => fn.id === id);
    functions.value = takeSnapshot().functions;
    activeId.value = id;
    blocksModel.write(next.blocks, next.positions);
    setSignature(next);
    projectsModel.save(takeSnapshot());
  }

  function writeProject(project) {
    const next = project.functions;
    const current = next.find((fn) => fn.id === project.activeId) || next[0];
    functions.value = next;
    activeId.value = current?.id || null;
    blocksModel.write(current?.blocks || {}, current?.positions || {});
    setSignature(current);
  }

  function changeVariable(id, draft) {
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

  return {
    functions,
    activeId,
    pins,
    snapshot() {
      return takeSnapshot();
    },
    load(project, cause = "load") {
      return dispatch({ type: "function:load", cause, projectId: project.id }, () => {
        writeProject(project);
        return { type: "function:loaded", cause, projectId: project.id, id: activeId.value };
      });
    },
    updateVariable(id, name, type) {
      return changeVariable(id, { name, type });
    },
    removeVariable(id) {
      return changeVariable(id);
    },
    select(id, cause = "user") {
      if (id === activeId.value) return;

      return dispatch({ type: "function:select", cause, id }, () => {
        applySelect(id);
        return { type: "function:selected", cause, id };
      });
    },
    revert(state) {
      return dispatch({ type: "editor:undo", cause: "undo" }, () => {
        const project = projectsModel.save(state);
        if (!project) return null;
        writeProject(project);
        return { type: "editor:undone", cause: "undo" };
      });
    },
    create(name, inputs, result = defaultResult, cause = "user", withFlow = false) {
      const outputs = result ? { result } : {};
      if (withFlow) {
        inputs = { prev: flowInput, ...inputs };
        outputs.next = flowOutput;
      }
      return dispatch({ type: "function:create", cause, name, inputs, outputs }, () => {
        const id = crypto.randomUUID();
        const next = [
          ...functions.value,
          {
            id,
            name,
            inputs,
            outputs,
            blocks: {},
            positions: {},
          },
        ];
        projectsModel.fill(next);
        functions.value = next;
        applySelect(id);
        return { type: "function:created", cause, id, name };
      });
    },
  };
});

const functionsModel = new FunctionsModel();

export default functionsModel;
