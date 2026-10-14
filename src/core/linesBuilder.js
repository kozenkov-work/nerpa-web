import { lineBuilder } from "./lineBuilder";
import hostCalls from "./consts/hostCalls";
import { blocks as newBlocks } from "./data/blocks";

export function linesBuilder(blocks) {
    const buildLines = (blockId) => newBlocks[blocks[blockId].type].build({lineBuilder, linesBuilder: buildLines, hostCalls, block: blocks[blockId]})

    return buildLines
}
