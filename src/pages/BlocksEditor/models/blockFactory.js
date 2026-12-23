import { getBlockDefinition } from "../../../core/data/blocks/index.js";

export function createBlock(type) {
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
  return newBlock.fabric?.(block) || block;
}
