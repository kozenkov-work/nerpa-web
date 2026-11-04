import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import blocksModel from "./BlocksModel";
import projectsModel from "./ProjectsModel";

const FunctionsModel = createModel(() => {
  const functions = signal([]);
  const activeId = signal(null);

  return {
    functions,
    activeId,
    snapshot() {
      const saved = JSON.parse(blocksModel.save());
      return {
        activeId: activeId.value,
        functions: functions.value.map((fn) =>
          fn.id === activeId.value
            ? { ...fn, blocks: saved.blocks, positions: saved.positions }
            : fn,
        ),
      };
    },
    load(project) {
      const next = project.functions;
      const current = next.find((fn) => fn.id === project.activeId) || next[0];
      functions.value = next;
      activeId.value = current?.id || null;
      blocksModel.load(
        JSON.stringify({
          blocks: current?.blocks || {},
          positions: current?.positions || {},
        }),
      );
    },
    select(id) {
      if (id === activeId.value) return;

      const next = functions.value.find((fn) => fn.id === id);
      functions.value = this.snapshot().functions;
      activeId.value = id;
      blocksModel.load(
        JSON.stringify({
          blocks: next.blocks,
          positions: next.positions,
        }),
      );
      projectsModel.save(this.snapshot());
    },
    create(name, inputs, outputs) {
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
      this.select(id);
    },
  };
});

const functionsModel = new FunctionsModel();

export default functionsModel;
