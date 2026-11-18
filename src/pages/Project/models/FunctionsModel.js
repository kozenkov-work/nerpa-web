import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import { defaultResult, setSignature } from "../../../core/data/blocks/signature.js";
import blocksModel from "./BlocksModel.js";
import projectsModel from "./ProjectsModel.js";
import { dispatch } from "../domainBus.js";

const FunctionsModel = createModel(() => {
  const functions = signal([]);
  const activeId = signal(null);

  function takeSnapshot() {
    const saved = JSON.parse(blocksModel.save());
    return {
      activeId: activeId.value,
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

  return {
    functions,
    activeId,
    snapshot() {
      return takeSnapshot();
    },
    load(project, cause = "load") {
      return dispatch({ type: "function:load", cause, projectId: project.id }, () => {
        const next = project.functions;
        const current = next.find((fn) => fn.id === project.activeId) || next[0];
        functions.value = next;
        activeId.value = current?.id || null;
        blocksModel.write(current?.blocks || {}, current?.positions || {});
        setSignature(current);
        return { type: "function:loaded", cause, projectId: project.id, id: activeId.value };
      });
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
        const current = state.functions.find((fn) => fn.id === state.activeId) || state.functions[0];
        functions.value = state.functions;
        activeId.value = current?.id || null;
        blocksModel.write(current?.blocks || {}, current?.positions || {});
        setSignature(current);
        projectsModel.save(takeSnapshot());
        return { type: "editor:undone", cause: "undo" };
      });
    },
    create(name, inputs, result = defaultResult, cause = "user") {
      const outputs = { result };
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
