import { getBlockDefinition } from "../blocks/index.js";
import { collectPins, namedPinReference } from "../blocks/pinCategory.js";

const expressions = new WeakMap();

export function compilePattern(pattern) {
  if (expressions.has(pattern)) return true;
  const { $regex, $flags = "" } = pattern;
  if (typeof $regex !== "string" || typeof $flags !== "string" || /[^imu]/.test($flags)
    || Object.keys(pattern).some((key) => !["$regex", "$flags"].includes(key))) return false;
  try {
    expressions.set(pattern, new RegExp($regex, $flags));
    return true;
  } catch {
    return false;
  }
}

export function resolve(value, captured) {
  return typeof value === "string" && value.startsWith("$") ? captured[value.slice(1)] : value;
}

export function matches(pattern, actual, captured) {
  if (!pattern || typeof pattern !== "object") return resolve(pattern, captured) === actual;
  if (Object.hasOwn(pattern, "$regex")) {
    return typeof actual === "string" && expressions.get(pattern)?.test(actual) === true;
  }
  return actual && typeof actual === "object" && Object.entries(pattern).every(([key, value]) =>
    Object.hasOwn(actual, key) && matches(value, actual[key], captured));
}

export function lessonState(project) {
  const pins = collectPins(project.functions);
  const graph = (id) => project.functions.find((fn) => fn.id === id)?.blocks;

  function semantic(type) {
    if (!type) return;
    const access = getBlockDefinition(type)?.variableAccess;
    if (access) {
      const variable = project.variables.find((item) => item.id === access.id);
      if (variable) return { kind: access.kind, variable };
    }
    const ref = namedPinReference(type);
    const pin = ref && pins.get(ref.id);
    if (pin?.name && pin.direction === ref.direction) {
      return { kind: "pin:" + ref.action, pin: { id: ref.id, ...pin } };
    }
  }

  function describe(message) {
    const fn = project.activeId;
    const type = message.blockType ?? graph(fn)?.[message.id]?.type;
    return { ...message, function: fn, semantic: semantic(type) };
  }

  function selects(query, type, captures) {
    return query.type ? type === query.type : matches(query.semantic, semantic(type), captures);
  }

  function evaluate(when, run, practice) {
    if (when.activeFunction) return project.activeId === when.activeFunction && {};
    if (when.variable) {
      const variable = project.variables.find((item) => matches(when.variable, item, run.captured));
      return variable && (when.bind ? { [when.bind]: variable.id } : {});
    }
    const blocks = graph(when.function ?? project.activeId);
    if (!blocks) return;
    const used = new Set(practice ? Object.values(run.captured) : []);
    const bindings = {};
    const entries = Object.entries(blocks);

    // Try another candidate if a later wire disambiguates identical blocks.
    function search(index) {
      if (index === when.all.length) {
        if (practice && run.editable?.some((id) => !Object.values(bindings).includes(id))) return;
        return { ...bindings };
      }
      const part = when.all[index];
      const captures = { ...run.captured, ...bindings };
      if (part.blockFields) {
        const { id, fields } = part.blockFields;
        const key = resolve(id, captures);
        return Object.hasOwn(blocks, key) && matches(fields, blocks[key], captures) && search(index + 1);
      }
      if (part.variable || part.activeFunction) {
        const found = evaluate(part, { captured: captures }, false);
        if (!found) return;
        Object.assign(bindings, found);
        const result = search(index + 1);
        if (part.bind) delete bindings[part.bind];
        return result;
      }
      const query = part.findBlock;
      if (!query) {
        const ids = connectionMembers(when, captures);
        const ok = part.connection
          ? connected(blocks, part.connection, captures, ids)
          : chainMatches(blocks, part.flowChain, captures);
        return ok && search(index + 1);
      }
      for (const [id, block] of entries) {
        if (used.has(id) || !selects(query, block.type, captures)
          || !matches(query.fields ?? {}, block, captures)) continue;
        used.add(id);
        bindings[query.bind] = id;
        const result = search(index + 1);
        if (result) return result;
        used.delete(id);
        delete bindings[query.bind];
      }
    }
    return search(0);
  }

  function permits(when, run, command) {
    if (when.function !== project.activeId) return false;
    const blocks = graph(when.function);
    const editable = new Set(run.editable);
    const queries = when.all.flatMap((part) => part.findBlock ?? []);
    const { captured } = run;
    const { type, id, blockType, fromId, outputName, toId, inputName } = command;
    if (type === "block:create") {
      const slots = queries.filter((query) => selects(query, blockType, captured));
      return slots.length > [...editable].filter((key) => blocks[key]?.type === blockType).length;
    }
    if (type === "block:remove") return editable.has(id) && !!blocks[id];
    if (type === "block:update" && editable.has(id) && blocks[id]) {
      return Object.keys(command.patch).every((key) => queries.some((query) =>
        selects(query, blocks[id].type, captured) && Object.hasOwn(query.fields ?? {}, key)));
    }
    if (type !== "block:connect" || !blocks[fromId]?.outputs[outputName]
      || (toId && !blocks[toId]?.inputs[inputName])) return false;

    const wires = when.all.filter((part) => part.connection).map(({ connection }) => connection);
    const chain = when.all.find((part) => part.flowChain)?.flowChain;
    const members = connectionMembers(when, captured);
    for (const key of editable) members.add(key);
    for (const ref of chain?.through ?? []) members.add(resolve(ref, captured));
    const endpoint = (ref) => endpointId(blocks, ref, captured, members);
    const start = chain && endpoint(chain.from);
    const end = chain && endpoint(chain.to);

    // Replacing an occupied input also removes the old source's wire.
    function allowed(from, output, to, input) {
      if (editable.has(from) && editable.has(to) && blocks[from].outputs[output]?.type !== "flow") return true;
      if (chain && output === "next" && input === "prev" &&
        (from === start || members.has(from)) && (to === end || members.has(to))) return true;
      return wires.some(([a, out, b, ...ports]) => out === output && ports.includes(input)
        && (editable.has(from) || endpoint(a) === from) && (editable.has(to) || endpoint(b) === to)
        && (!editable.has(from) || queries.some((q) => "$" + q.bind === a && selects(q, blocks[from].type, captured)))
        && (!editable.has(to) || queries.some((q) => "$" + q.bind === b && selects(q, blocks[to].type, captured))));
    }
    const target = blocks[fromId]?.outputs[outputName]?.target;
    const source = blocks[toId]?.inputs[inputName]?.source;
    const replacingEnd = (from, to) => from === endpoint("function:tail") && to === endpoint("function:end")
      && (chain?.from === "function:tail" || wires.some(([a]) => a === "function:tail"));
    return (!toId || allowed(fromId, outputName, toId, inputName))
      && (!target || allowed(fromId, outputName, target.id, target.input) || replacingEnd(fromId, target.id))
      && (!source || allowed(source.id, source.output, toId, inputName) || replacingEnd(source.id, toId));
  }

  return { describe, evaluate, permits };
}

function connectionMembers(when, captures) {
  const ids = new Set();
  for (const { connection } of when.all) {
    if (!connection) continue;
    for (const ref of [connection[0], connection[2]]) {
      if (ref.startsWith("$") && captures[ref.slice(1)]) ids.add(resolve(ref, captures));
    }
  }
  return ids;
}

function wired(blocks, from, output, to, input) {
  const target = blocks[from]?.outputs[output]?.target;
  const source = blocks[to]?.inputs[input]?.source;
  return !!target && !!source && target.id === to && target.input === input
    && source.id === from && source.output === output;
}

function endpointId(blocks, ref, captures, members) {
  if (ref.startsWith("$")) return resolve(ref, captures);
  const boundary = (type) => {
    const ids = Object.keys(blocks).filter((id) => blocks[id].type === type);
    if (ids.length === 1) return ids[0];
  };
  if (ref === "function:end") return boundary("flow-functions-end");
  let id = boundary("flow-functions-start");
  if (ref === "function:start") return id;
  const visited = new Set();
  while (id && !visited.has(id)) {
    visited.add(id);
    const next = blocks[id].outputs.next?.target?.id;
    if (!next || members.has(next) || next === boundary("flow-functions-end")) return id;
    if (!wired(blocks, id, "next", next, "prev")) return;
    id = next;
  }
}

function connected(blocks, [a, output, b, ...inputs], captures, members) {
  return inputs.some((input) => wired(blocks, endpointId(blocks, a, captures, members), output,
    endpointId(blocks, b, captures, members), input));
}

function chainMatches(blocks, chain, captures) {
  const ids = chain.through.map((ref) => resolve(ref, captures));
  const members = new Set(ids);
  let current = endpointId(blocks, chain.from, captures, members);
  const end = endpointId(blocks, chain.to, captures, members);
  if (!current || !end || new Set([current, ...ids, end]).size !== ids.length + 2) return false;
  const path = [];
  for (let i = 0; i <= ids.length; i++) {
    const output = blocks[current]?.outputs.next;
    const next = output?.target?.id;
    if (output?.type !== "flow" || blocks[next]?.inputs.prev?.type !== "flow"
      || !wired(blocks, current, "next", next, "prev")) return false;
    if (i === ids.length) {
      return next === end && (chain.before ?? []).every(([a, b]) =>
        path.indexOf(resolve(a, captures)) < path.indexOf(resolve(b, captures)));
    }
    if (!members.delete(next) || (chain.order !== "any" && next !== ids[i])) return false;
    path.push(next);
    current = next;
  }
}
