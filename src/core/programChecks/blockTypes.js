
export const startType = "flow-functions-start";
export const endType = "flow-functions-end";
export const whileType = "flow-loops-whileDo";
export const endOfLoopType = "flow-loops-endOfLoop";
export const ifType = "flow-conditions-ifThen";
export const endOfConditionType = "flow-conditions-endOfCondition";

export function isFlowCall(block) {
  return block?.type.startsWith("my-") && block.outputs.next?.type === "flow";
}
