import categories from "./categories/index.js";
import { prepareBlocks } from "./prepareBlocks.js";
import { namedPinDefinition } from "./pinCategory.js";

const blocks = prepareBlocks(categories);

export function getBlockDefinition(type) {
  return Object.hasOwn(blocks, type) ? blocks[type] : namedPinDefinition(type);
}

export { categories, blocks };
