import { inferBlockTypes } from "../../../core/inferBlockTypes.js";
import { signal, computed, createModel } from "@preact/signals";
import { signature } from "../../../core/data/blocks/signature.js";
import projectsModel from "../../../models/ProjectsModel.js";
import { dispatch, inCommand } from "../domainBus.js";
import { connectBlocks, disconnect } from "./blockConnections.js";
import { createBlock } from "./blockFactory.js";

const BlocksModel = createModel(() => {
  const blocks = signal({});
  const positions = signal({});

  return {
    positions,
    resolved: computed(() => inferBlockTypes(blocks.value)),
    blocks,
    update(id, patch, cause = "user") {
      return dispatch({ type: "block:update", cause, id, patch }, () => {
        const block = blocks.value[id];
        if (!block) return null;
        blocks.value = {
          ...blocks.value,
          [id]: {
            ...block,
            ...patch,
            ...(block.type === "operations-convert" && patch.targetType ? {
              outputs: { result: { ...block.outputs.result, type: patch.targetType } },
            } : {}),
          },
        };
        return { type: "block:updated", cause, id, patch };
      });
    },
    move(axis, id, value) {
      positions.value = {
        ...positions.value,
        [id]: {
          ...positions.value[id],
          [axis]: value,
        },
      };
    },
    connect(...args) {
      return connectBlocks(blocks, ...args);
    },
    remove(id, cause = "user") {
      return dispatch({ type: "block:remove", cause, id }, () => {
        const block = blocks.value[id];
        if (!block) return null;

        const next = { ...blocks.value };

        for (const { source } of Object.values(block.inputs)) {
          if (source && next[source.id]?.outputs[source.output]?.target?.id === id) {
            disconnect(next, source.id, source.output);
          }
        }
        for (const name of Object.keys(block.outputs)) disconnect(next, id, name);

        delete next[id];
        blocks.value = next;

        const { [id]: removed, ...rest } = positions.value;
        positions.value = rest;
        return { type: "block:removed", cause, id, blockType: block.type };
      });
    },
    create(type, cause = "user", position = { x: 400, y: 100 }) {
      return dispatch({ type: "block:create", cause, blockType: type }, () => {
        const id = crypto.randomUUID();
        blocks.value = {
          ...blocks.value,
          [id]: createBlock(type),
        };

        positions.value = {
          ...positions.value,
          [id]: position,
        };
        return { type: "block:created", cause, id, blockType: type };
      });
    },
    write(nextBlocks, nextPositions) {
      if (!inCommand()) throw new Error("Запись графа мимо команды");
      blocks.value = nextBlocks;
      positions.value = nextPositions;
    },
    save() {
      return JSON.stringify({
        blocks: blocks.value,
        positions: positions.value,
      });
    },
    load(str, cause = "load") {
      const data = JSON.parse(str);
      return dispatch({ type: "block:load", cause }, () => {
        this.write(data.blocks, data.positions);
        return { type: "block:loaded", cause };
      });
    },
    build() {
      return projectsModel.build([{ ...signature.value, blocks: blocks.value }]);
    },
  };
});

const blocksModel = new BlocksModel();
if (typeof window !== "undefined") window.blocksModel = blocksModel;

export default blocksModel;
