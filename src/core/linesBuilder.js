import { lineBuilder } from "./lineBuilder";
import hostCalls from "./consts/hostCalls";
import mathOps from "./consts/mathOps";
import { blocks as newBlocks } from "./data/blocks";

export function linesBuilder(blocks, strings = []) {
  const buildLines = (blockId) => {
    const block = blocks[blockId];
    return newBlocks[block.type].build({
      lineBuilder,
      linesBuilder: buildLines,
      hostCalls,
      mathOps,
      block,
      strings,
    });
  };

  return buildLines;
}
