import { BLOCKS_CODE } from "../../consts/projectTypes.js";
import { compilePattern } from "./state.js";
import { blocks } from "../blocks/index.js";

const commands = new Set([
  "block:create", "block:update", "block:remove", "block:connect",
  "function:create", "variable:create", "variable:update", "variable:remove",
]);

export const facts = new Map([
  ["block:created", ["id", "blockType"]],
  ["block:updated", ["id", "patch"]],
  ["block:removed", ["id", "blockType"]],
  ["block:connected", ["fromId", "outputName", "toId", "inputName"]],
  ["block:disconnected", ["fromId", "outputName"]],
  ["function:created", ["id", "name"]],
  ["function:selected", ["id"]],
  ["variable:created", ["projectId", "variable"]],
  ["variable:updated", ["projectId", "id"]],
  ["variable:removed", ["projectId", "id"]],
]);

const record = (value) => value && typeof value === "object" && !Array.isArray(value);
const identifier = (value) => typeof value === "string" && /^[\w-]+$/.test(value) && value !== "__proto__";

export function transitions(node, policy) {
  return [...(node.transitions ?? []), ...(policy?.transitions ?? [])];
}

function requireField(ok, where) {
  if (!ok) throw new Error(`Ошибка в учебной программе: ${where}`);
}

function checkReferences(value, names, where) {
  if (typeof value === "string" && value.startsWith("$")) {
    requireField(identifier(value.slice(1)) && (!names || names.has(value.slice(1))), `${where} / ${value}`);
  } else if (value && typeof value === "object") {
    if (Object.hasOwn(value, "$regex") || Object.hasOwn(value, "$flags")) {
      requireField(compilePattern(value), where + " / regex");
      return;
    }
    if (Object.hasOwn(value, "semantic")) checkSemantic(value.semantic, where);
    Object.values(value).forEach((part) => checkReferences(part, names, where));
  }
}

const only = (item, keys) => record(item) && Object.keys(item).every((key) => keys.includes(key));
const reference = (ref) => typeof ref === "string" && ref.startsWith("$") && identifier(ref.slice(1));
const endpoint = (ref) => reference(ref) || ["function:start", "function:end", "function:tail"].includes(ref);

function checkSemantic(value, where) {
  const variable = ["variable:read", "variable:write"].includes(value?.kind);
  const key = variable ? "variable" : "pin";
  const target = value?.[key];
  requireField((variable || ["pin:digitalRead", "pin:digitalWrite", "pin:analogRead", "pin:analogWrite"].includes(value?.kind))
    && only(value, ["kind", key]) && only(target, ["id", "name"])
    && (Object.hasOwn(target, "id") || Object.hasOwn(target, "name"))
    && (target.id === undefined || identifier(target.id) || reference(target.id))
    && (target.name === undefined || typeof target.name === "string" || (record(target.name) && compilePattern(target.name))), where);
}

function checkWhen(when, names, where) {
  const check = (ok) => requireField(ok, where + " / when");
  check(record(when));
  if (when.activeFunction !== undefined) {
    check(only(when, ["activeFunction"]) && identifier(when.activeFunction));
    return;
  }
  if (when.variable !== undefined) {
    check(only(when, ["variable", "bind"]) && only(when.variable, ["name", "type", "id"])
      && Object.keys(when.variable).length && (when.bind === undefined || identifier(when.bind)));
    checkReferences(when.variable, names, where);
    if (when.bind) names?.add(when.bind);
    return;
  }
  check(only(when, ["function", "all"]) && (when.function === undefined || identifier(when.function))
    && Array.isArray(when.all) && when.all.length);
  const local = new Set();
  for (const part of when.all) {
    check(record(part));
    if (part.variable !== undefined || part.activeFunction !== undefined) {
      checkWhen(part, names, where);
      if (part.bind) {
        check(!local.has(part.bind));
        local.add(part.bind);
      }
      continue;
    }
    check(identifier(when.function) && Object.keys(part).length === 1);
    const { findBlock: query, blockFields, connection, flowChain: chain } = part;
    if (blockFields) {
      check(only(blockFields, ["id", "fields"]) && reference(blockFields.id)
        && record(blockFields.fields) && Object.keys(blockFields.fields).length);
      checkReferences(blockFields, names, where);
    } else if (query) {
      check(only(query, ["type", "semantic", "fields", "bind"]) && identifier(query.bind) && !local.has(query.bind)
        && (query.fields === undefined || record(query.fields))
        && (query.semantic !== undefined ? query.type === undefined
          : identifier(query.type) && Object.hasOwn(blocks, query.type)));
      if (query.fields) {
        const fields = blocks[query.type]?.fields ?? [];
        check(Object.keys(query.fields).every((key) => fields.some((field) => field.name === key)));
      }
      checkReferences(query, names, where);
      names?.add(query.bind);
      local.add(query.bind);
    } else if (connection) {
      check(Array.isArray(connection) && connection.length >= 4 && endpoint(connection[0]) && endpoint(connection[2])
        && identifier(connection[1]) && connection.slice(3).every(identifier));
      checkReferences(connection, names, where);
    } else {
      check(only(chain, ["from", "to", "through", "order", "before"]) && endpoint(chain.from) && endpoint(chain.to)
        && Array.isArray(chain.through) && chain.through.every(reference)
        && new Set(chain.through).size === chain.through.length
        && [undefined, "any", "fixed"].includes(chain.order)
        && (chain.before === undefined || (Array.isArray(chain.before) && chain.before.every((pair) =>
          Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] && pair.every((ref) => chain.through.includes(ref))))));
      checkReferences(chain, names, where);
    }
  }
}

export function validate(lesson) {
  const { id, nodes, start, interactions = {} } = lesson;
  requireField(lesson.title && Number.isInteger(lesson.version) && lesson.editor === BLOCKS_CODE, id);
  requireField(record(nodes) && identifier(start) && Object.hasOwn(nodes, start)
    && !nodes[start]?.terminal, `${id} / start / ${start}`);
  requireField(record(interactions), `${id} / interactions`);

  function checkEdges(owner, where) {
    requireField(owner.highlight === undefined || typeof owner.highlight === "string", `${where} / highlight`);
    requireField(owner.transitions === undefined || Array.isArray(owner.transitions), `${where} / transitions`);
    for (const edge of owner.transitions ?? []) {
      const event = edge?.event;
      const path = `${where} / ${event} → ${edge?.to}`;
      requireField(identifier(edge?.to) && Object.hasOwn(nodes, edge.to), path);
      requireField(edge.match === undefined || record(edge.match), path);
      checkReferences(edge.match, null, path);
      requireField(event === "state:changed" || edge.when === undefined, path);
      if (event === "state:changed") {
        requireField(record(edge.when) && edge.match === undefined && edge.capture === undefined, path);
        checkWhen(edge.when, null, path);
      } else if (event === "command:rejected") {
        requireField(!Object.hasOwn(edge.match ?? {}, "type") || commands.has(edge.match.type)
          || (record(edge.match.type) && compilePattern(edge.match.type)), path);
      } else if (!facts.has(event)) {
        requireField(typeof event === "string" && event.startsWith("button:")
          && identifier(event.slice(7)) && !edge.match && !edge.capture, path);
      }
      if (edge.capture !== undefined) {
        requireField(record(edge.capture) && facts.has(event), `${path} / capture`);
        for (const [name, field] of Object.entries(edge.capture)) {
          requireField(identifier(name) && facts.get(event).includes(field), `${path} / capture / ${name} = ${field}`);
        }
      }
    }
  }

  for (const [key, policy] of Object.entries(interactions)) {
    const where = `${id} / interactions / ${key}`;
    requireField(identifier(key) && Array.isArray(policy?.allow), where);
    for (const rule of policy.allow) {
      checkReferences(rule?.match, null, where);
      requireField(commands.has(rule?.type)
        && Object.keys(rule).every((key) => ["type", "match", "patchKeys"].includes(key))
        && (rule.match === undefined || record(rule.match))
        && (rule.patchKeys === undefined || (rule.type === "block:update"
          && Array.isArray(rule.patchKeys) && rule.patchKeys.every(identifier))), `${where} / allow / ${rule?.type}`);
    }
    checkEdges(policy, where);
    if (policy.practice !== undefined) {
      const goals = policy.transitions?.filter((edge) => edge.event === "state:changed");
      requireField(policy.practice === true && !policy.allow.length && goals?.length === 1
        && identifier(goals[0].when.function) && Array.isArray(goals[0].when.all)
        && goals[0].when.all.filter((p) => p?.flowChain).length <= 1
        && !goals[0].when.all.some((part) => ["flow-functions-start", "flow-functions-end"].includes(part?.findBlock?.type)), where);
    }
  }

  const graph = new Map();
  for (const [key, node] of Object.entries(nodes)) {
    const where = `${id} / nodes / ${key}`;
    requireField(identifier(key) && record(node), where);
    if (node.terminal === true) {
      requireField(Object.keys(node).length === 1, `${where} / terminal`);
      continue;
    }
    requireField(node.terminal === undefined && ["happy", "neutral", "pointing", "thinking"].includes(node.pose)
      && Array.isArray(node.content) && node.content.length, where);
    requireField(node.interaction === undefined || (identifier(node.interaction)
      && Object.hasOwn(interactions, node.interaction)), `${where} / interaction / ${node.interaction}`);
    checkEdges(node, where);
    const policy = node.interaction && interactions[node.interaction];
    const edges = transitions(node, policy);
    requireField(edges.length, `${where} / transitions`);
    const buttons = new Set();
    for (const part of node.content) {
      if (part?.type === "text" && typeof part.value === "string") continue;
      requireField(part?.type === "button" && typeof part.label === "string" && part.label
        && identifier(part.event) && edges.some((edge) => edge.event === `button:${part.event}`),
      `${where} / content / ${part?.event}`);
      buttons.add(`button:${part.event}`);
    }
    for (const edge of edges) {
      requireField(!edge.event.startsWith("button:") || buttons.has(edge.event), `${where} / ${edge.event}`);
    }
    graph.set(key, { edges, policy, node });
  }

  const visiting = new Set();
  const visited = new Set();
  function visit(key) {
    requireField(!visiting.has(key), id + " / автоматический цикл / " + key);
    if (visited.has(key)) return;
    visiting.add(key);
    for (const edge of graph.get(key)?.edges ?? []) if (edge.when) visit(edge.to);
    visiting.delete(key);
    visited.add(key);
  }
  graph.forEach((_, key) => visit(key));

  // At a merge only captures guaranteed on every incoming path are available.
  const available = new Map([[start, new Set()]]);
  const pending = [start];
  while (pending.length) {
    const key = pending.pop();
    const entry = graph.get(key);
    if (!entry) continue;
    const { edges, policy, node } = entry;
    const names = available.get(key);
    checkReferences([policy?.allow, (node.highlight ?? policy?.highlight)?.split(":"),
      edges.map((edge) => edge.match)], names, `${id} / ${key}`);
    for (const edge of edges) {
      const incoming = new Set([...names, ...Object.keys(edge.capture ?? {})]);
      if (edge.when) checkWhen(edge.when, incoming, id + " / " + key);
      const previous = available.get(edge.to);
      if (previous) {
        for (const name of incoming) if (!previous.has(name)) incoming.delete(name);
        if (previous.size === incoming.size) continue;
      }
      available.set(edge.to, incoming);
      pending.push(edge.to);
    }
  }
  requireField([...available.keys()].some((key) => nodes[key].terminal), `${id} / нет пути к terminal`);
  return available;
}
