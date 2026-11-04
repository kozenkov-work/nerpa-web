import { signal, computed } from "@preact/signals";
import { createModel } from "@preact/signals";
import { blocks as newBlocks } from "@/core/data/blocks";
import { blocks } from "../../../core/data/blocks";
import { linesBuilder } from "../../../core/linesBuilder";
import { binaryBuilder } from "../../../core/binaryBuilder";

const BlocksModel = createModel(() => {
  const blocks = signal({});
  const positions = signal({});

  return {
    positions,
    blocks,
    update(id, patch) {
      const block = blocks.value[id];
      if (!block) return;
      blocks.value = {
        ...blocks.value,
        [id]: {
          ...block,
          ...patch,
        },
      };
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
    connect(fromId, outputName, toId, inputName) {
      if (
        toId &&
        blocks.value[toId].inputs[inputName].type !==
        blocks.value[fromId].outputs[outputName].type
      ) {
        //TODO: add error handling
        console.error("Input and output type mismatch");
        return;
      }

      const fromBlock = blocks.value[fromId];
      const toBlock = blocks.value[toId];

      if (toId) {
        blocks.value = {
          ...blocks.value,
          [toId]: {
            ...toBlock,
            inputs: {
              ...toBlock.inputs,
              [inputName]: {
                ...toBlock.inputs[inputName],
                source: {
                  id: fromId,
                  output: outputName,
                },
              },
            },
          },
        };
      }

      blocks.value = {
        ...blocks.value,
        [fromId]: {
          ...fromBlock,
          outputs: {
            ...fromBlock.outputs,
            [outputName]: {
              ...blocks.value[fromId].outputs[outputName],
              target: toId
                ? {
                  id: toId,
                  input: inputName,
                }
                : null,
            },
          },
        },
      };
    },
    remove(id) {
      const block = blocks.value[id];
      if (!block) return;

      const next = { ...blocks.value };

      for (const input of Object.values(block.inputs)) {
        const source = input.source;
        if (!source || !next[source.id]) continue;
        const from = next[source.id];
        next[source.id] = {
          ...from,
          outputs: {
            ...from.outputs,
            [source.output]: {
              ...from.outputs[source.output],
              target: null,
            },
          },
        };
      }

      for (const output of Object.values(block.outputs)) {
        const target = output.target;
        if (!target?.id || !next[target.id]) continue;
        const to = next[target.id];
        const { source, ...input } = to.inputs[target.input];
        next[target.id] = {
          ...to,
          inputs: {
            ...to.inputs,
            [target.input]: input,
          },
        };
      }

      delete next[id];
      blocks.value = next;

      const { [id]: removed, ...rest } = positions.value;
      positions.value = rest;
    },
    create(type) {
      const id = crypto.randomUUID();
      const newBlock = newBlocks[type];

      const block = {
        type,
        inputs: Object.keys(newBlock.inputs).reduce(
          (inputs, input) => ({
            ...inputs,
            [input]: {
              type: newBlock.inputs[input].type,
            },
          }),
          {},
        ),
        outputs: Object.keys(newBlock.outputs).reduce(
          (outputs, output) => ({
            ...outputs,
            [output]: {
              type: newBlock.outputs[output].type,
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
        [id]: {
          x: 400,
          y: 100,
        },
      };
    },
    save() {
      return JSON.stringify({
        blocks: blocks.value,
        positions: positions.value,
      });
    },
    load(str) {
      const { blocks, positions } = JSON.parse(str);
      this.blocks.value = blocks;
      this.positions.value = positions;
    },
    build() {
      const blocks = this.blocks.value

      const rootBlock = Object.entries(blocks).find(([, block]) => block.type === 'flow-functions-start')[0]

      const buildLines = linesBuilder(blocks)

      const lines = buildLines(rootBlock)

      return binaryBuilder(lines)
    }
  };
});

const blocksModel = new BlocksModel();
window.blocksModel = blocksModel;

export default blocksModel;
