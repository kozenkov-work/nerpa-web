import { signal, createModel } from "@preact/signals";
import { getBlockDefinition } from "../../../core/data/blocks/index.js";
import { signature } from "../../../core/data/blocks/signature.js";
import projectsModel from "../../../models/ProjectsModel.js";
import { createDiagnostic, diagnosticLocation, inputTypeMismatch } from "../../../core/diagnostics.js";
import { dispatch, inCommand } from "../domainBus.js";
import { publishDiagnostic } from "../reportError.js";

function disconnect(blocks, fromId, outputName) {
  const from = blocks[fromId];
  const output = from.outputs[outputName];
  const target = output.target;
  if (!target) return;
  const to = blocks[target.id];
  const input = to?.inputs?.[target.input];
  if (input?.source?.id === fromId && input.source.output === outputName) {
    blocks[target.id] = { ...to, inputs: { ...to.inputs, [target.input]: { ...input, source: null } } };
  }
  const current = blocks[fromId];
  blocks[fromId] = { ...current, outputs: { ...current.outputs, [outputName]: { ...output, target: null } } };
}

const BlocksModel = createModel(() => {
  const blocks = signal({});
  const positions = signal({});

  return {
    positions,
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
    connect(fromId, outputName, toId, inputName, cause = "user") {
      let diagnostic;
      const result = dispatch(
        { type: "block:connect", cause, fromId, outputName, toId, inputName },
        () => {
          const current = blocks.value;
          const output = current[fromId]?.outputs[outputName];
          const to = current[toId];
          const input = to?.inputs[inputName];
          if (!output || (toId && !input)) return null;

          if (input && input.type !== output.type) {
            diagnostic = createDiagnostic(
              "type-mismatch",
              inputTypeMismatch(input.type, output.type),
              diagnosticLocation(signature.value, toId, to, { side: "inputs", port: inputName }),
            );
            return null;
          }
          if (!toId && !output.target) return null;

          const next = { ...current };
          disconnect(next, fromId, outputName);
          if (toId) {
            const source = next[toId].inputs[inputName].source;
            if (source && next[source.id]?.outputs[source.output]) disconnect(next, source.id, source.output);
            const toBlock = next[toId];
            next[toId] = {
              ...toBlock,
              inputs: {
                ...toBlock.inputs,
                [inputName]: { ...toBlock.inputs[inputName], source: { id: fromId, output: outputName } },
              },
            };
            const from = next[fromId];
            next[fromId] = {
              ...from,
              outputs: { ...from.outputs, [outputName]: { ...output, target: { id: toId, input: inputName } } },
            };
          }

          blocks.value = next;
          if (!toId) return { type: "block:disconnected", cause, fromId, outputName };
          return { type: "block:connected", cause, fromId, outputName, toId, inputName };
        },
      );
      if (diagnostic) publishDiagnostic(projectsModel.currentId.value, "editor", diagnostic);
      return result;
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
        return { type: "block:removed", cause, id };
      });
    },
    create(type, cause = "user", position = { x: 400, y: 100 }) {
      return dispatch({ type: "block:create", cause, blockType: type }, () => {
        const id = crypto.randomUUID();
        const newBlock = getBlockDefinition(type);
        const shape = newBlock.sockets ? newBlock.sockets() : newBlock;

        const block = {
          type,
          inputs: Object.keys(shape.inputs).reduce(
            (inputs, input) => ({
              ...inputs,
              [input]: {
                type: shape.inputs[input].type,
              },
            }),
            {},
          ),
          outputs: Object.keys(shape.outputs).reduce(
            (outputs, output) => ({
              ...outputs,
              [output]: {
                type: shape.outputs[output].type,
                target: null,
              },
            }),
            {},
          ),
        };

        blocks.value = {
          ...blocks.value,
          [id]: newBlock.fabric?.(block) || block,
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
