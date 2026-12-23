import { computed, createModel, signal } from "@preact/signals";
import { collectPins } from "../../../core/data/blocks/pinCategory.js";
import { defaultResult, flowInput, flowOutput, setSignature, syncFunctionBlocks } from "../../../core/data/blocks/signature.js";
import blocksModel from "./BlocksModel.js";
import projectsModel from "../../../models/ProjectsModel.js";
import { dispatch } from "../domainBus.js";
import { changeVariable } from "./variableCommands.js";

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

  function changeFunction(id, draft) {
    const cause = "user";
    return dispatch({ type: draft ? "function:update" : "function:remove", cause, id }, () => {
      const state = takeSnapshot();
      const original = state.functions.find((fn) => fn.id === id);
      if (!original || original.fixed) return null;

      // Empty ports disconnect both ends of all calls before their blocks disappear.
      const callee = draft ? { ...original, ...draft } : { id, inputs: {}, outputs: {} };
      const next = state.functions.filter((fn) => draft || fn.id !== id).map((fn) => {
        const owner = fn.id === id ? callee : fn;
        const blocks = syncFunctionBlocks(owner, callee);
        if (draft) return { ...owner, blocks };
        const positions = { ...owner.positions };
        for (const [key, block] of Object.entries(blocks)) {
          if (block.type !== `my-${id}`) continue;
          delete blocks[key];
          delete positions[key];
        }
        return { ...owner, blocks, positions };
      });
      writeProject(projectsModel.save({
        ...state, functions: next,
        activeId: !draft && state.activeId === id ? "setup" : state.activeId,
      }));
      return { type: draft ? "function:updated" : "function:removed", cause, id };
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
      return changeVariable(takeSnapshot, writeProject, id, { name, type });
    },
    removeVariable(id) {
      return changeVariable(takeSnapshot, writeProject, id);
    },
    updateFunction(id, name, inputs, outputs) {
      return changeFunction(id, { name, inputs, outputs });
    },
    removeFunction(id) {
      return changeFunction(id, null);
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
