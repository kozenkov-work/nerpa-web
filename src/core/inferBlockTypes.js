import { getBlockDefinition } from "./data/blocks/index.js";

// Each block owns one independent T. Fixed ports constrain T but never become
// part of it (in particular, a conversion separates two groups).
function root(group) {
  while (group.parent) {
    group.parent = group.parent.parent ?? group.parent;
    group = group.parent;
  }
  return group;
}

function restrict(group, allowed) {
  group.types = group.types.filter((type) => allowed.includes(type));
}

function join(left, right) {
  if (left === right) return;
  if (left.size < right.size) [left, right] = [right, left];
  right.parent = left;
  left.size += right.size;
  restrict(left, right.types);
}

export function inferBlockTypes(blocks) {
  const groups = new Map();
  const edges = [];
  for (const [id, block] of Object.entries(blocks)) {
    const types = getBlockDefinition(block.type)?.generics?.T;
    if (types) groups.set(id, { types, size: 1 });
    for (const output of Object.values(block.outputs)) {
      const target = output.target;
      const input = blocks[target?.id]?.inputs?.[target?.input];
      if (target && input) edges.push({ id, output, input });
    }
  }

  for (const { id, output, input } of edges) {
    const from = output.type === "T" && groups.get(id);
    const to = input.type === "T" && groups.get(output.target.id);
    if (from && to) join(root(from), root(to));
    else if (from) restrict(root(from), [input.type]);
    else if (to) restrict(root(to), [output.type]);
  }

  const conflicts = new Set();
  for (const { output, input } of edges) {
    if (output.type !== "T" && input.type !== "T" && output.type !== input.type) {
      conflicts.add(output);
      conflicts.add(input);
    }
  }

  return Object.fromEntries(Object.entries(blocks).map(([id, block]) => {
    const allowed = groups.has(id) ? root(groups.get(id)).types : [];
    function resolve(ports) {
      return Object.fromEntries(Object.entries(ports).map(([name, port]) => {
        if (conflicts.has(port)) return [name, { ...port, conflict: true }];
        if (port.type !== "T") return [name, port];
        return [name, {
          ...port, allowed, conflict: !allowed.length,
          type: allowed.length === 1 ? allowed[0] : "T",
        }];
      }));
    }
    return [id, { ...block, inputs: resolve(block.inputs), outputs: resolve(block.outputs) }];
  }));
}
