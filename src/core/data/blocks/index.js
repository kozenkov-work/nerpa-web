import categories from "./categories/index.js";
import { prepareBlocks } from "./prepareBlocks.js";

const blocks = prepareBlocks(categories);

export { categories, blocks };
