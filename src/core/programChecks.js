import { blockShape, createDiagnostic, diagnosticLocation, inputTypeMismatch } from "./diagnostics.js";

const startType = "flow-functions-start";
const endType = "flow-functions-end";

function graph(fn) {
  const blocks = fn.blocks;
  const entries = Object.entries(blocks);
  const starts = entries.filter(([, block]) => block.type === startType).map(([id]) => id);
  const ends = entries.filter(([, block]) => block.type === endType).map(([id]) => id);
  const root = fn.fixed ? starts[0] : ends[0];
  const nodes = new Map();
  const cycles = new Set();
  const path = new Set();

  function visit(id) {
    if (path.has(id)) cycles.add(id);
    if (!blocks[id] || nodes.has(id)) return;
    const block = blocks[id];
    const shape = blockShape(block.type, fn);
    nodes.set(id, { block, shape });
    path.add(id);
    for (const name of Object.keys(shape?.inputs || {})) {
      const input = block.inputs?.[name];
      if (input?.source && shape.inputs[name].type !== "flow") visit(input.source.id);
    }
    for (const name of Object.keys(shape?.outputs || {})) {
      const output = block.outputs?.[name];
      if (output?.target && shape.outputs[name].type === "flow") visit(output.target.id);
    }
    path.delete(id);
  }

  if (root) visit(root);
  const missingStart = fn.fixed && !root && entries.find(([, block]) =>
    [...Object.values(block.inputs || {}), ...Object.values(block.outputs || {})].some((port) => port.type === "flow"),
  )?.[0];
  const diagnostic = (code, message, blockId, port) =>
    createDiagnostic(code, message, diagnosticLocation(fn, blockId, blocks[blockId], port));
  return { fn, entries, starts, ends, root, missingStart, nodes, cycles, diagnostic };
}

function checkFunctionBoundaries({ graphs, calls }) {
  const errors = [];
  for (const { fn, entries, starts, ends, missingStart, diagnostic } of graphs.values()) {
    if (missingStart) {
      errors.push(diagnostic("missing-start", "Нет блока «Начало функции».", missingStart));
    }
    if (!fn.fixed && !ends.length && (entries.length || calls.has(fn.id))) {
      errors.push(diagnostic("missing-end", "Нет блока «Конец функции», который возвращает результат.", entries[0]?.[0]));
    }
    for (const [ids, label] of [[starts, "Начало функции"], [ends, "Конец функции"]]) {
      for (const id of ids.slice(1)) {
        errors.push(diagnostic("duplicate-boundary", `Лишний блок «${label}».`, id));
      }
    }
  }
  return errors;
}

function checkUnreachableBlocks({ graphs }) {
  const errors = [];
  for (const { fn, entries, starts, ends, root, missingStart, nodes, diagnostic } of graphs.values()) {
    if (!root && (!fn.fixed || missingStart)) continue;

    const excluded = new Set([...starts, ...ends.slice(1)]);
    for (const [id] of entries) {
      if (!nodes.has(id) && !excluded.has(id)) {
        errors.push(diagnostic("unreachable-block", "Блок не участвует в выполнении функции.", id));
      }
    }
  }
  return errors;
}

function checkPorts({ graphs }) {
  const errors = [];
  for (const { fn, nodes, diagnostic } of graphs.values()) {
    for (const [id, { block, shape }] of nodes) {
      if (!shape) continue;
      for (const [side, otherSide, link, otherLink, otherPort] of [
        ["inputs", "outputs", "source", "target", "output"],
        ["outputs", "inputs", "target", "source", "input"],
      ]) {
        const isInput = side === "inputs";
        for (const [name, port] of Object.entries(shape[side] || {})) {
          const current = block[side]?.[name];
          const edge = current?.[link];
          const details = { port: name, side };
          if (!edge) {
            if (current && (port.optional || (!isInput && port.type !== "flow"))) continue;
            errors.push(diagnostic(isInput ? "missing-input" : "missing-output", isInput ? "Не подключён обязательный вход." : "Не подключён обязательный выход.", id, details));
            continue;
          }
          const peer = fn.blocks[edge.id]?.[otherSide]?.[edge[otherPort]];
          const back = peer?.[otherLink];
          if (!peer || back?.id !== id || back[isInput ? "input" : "output"] !== name) {
            errors.push(diagnostic("broken-wire", "Повреждено соединение.", id, details));
          } else if (port.type !== peer.type) {
            const message = isInput ? inputTypeMismatch(port.type, peer.type) : inputTypeMismatch(peer.type, port.type);
            errors.push(diagnostic("type-mismatch", message, isInput ? id : edge.id, isInput ? details : { side: otherSide, port: edge.input }));
          } else if (current.type !== port.type) {
            errors.push(diagnostic("broken-wire", "Изменился тип порта.", id, details));
          }
        }
      }
    }
  }
  return errors;
}

function checkBlockReferences({ graphs, variables }) {
  const errors = [];
  for (const { nodes, diagnostic } of graphs.values()) {
    for (const [id, { block, shape }] of nodes) {
      const variable = /^variables-(?:get|set)-(.+)$/.exec(block.type)?.[1];
      const called = block.type.startsWith("my-") ? block.type.slice(3) : null;
      if (variable && (!variables.has(variable) || !shape)) {
        errors.push(diagnostic("unknown-variable", "Блок ссылается на недоступную переменную.", id));
      } else if (called && (!graphs.has(called) || !shape)) {
        errors.push(diagnostic("unknown-function", "Блок вызывает недоступную функцию.", id));
      } else if (!shape) {
        errors.push(diagnostic("unknown-block", `Неизвестный блок «${block.type}».`, id));
      }
    }
  }
  return errors;
}

function checkCycles({ graphs }) {
  return [...graphs.values()].flatMap(({ cycles, diagnostic }) => [...cycles].map((id) =>
    diagnostic("graph-cycle", "Соединения образуют цикл. Для повторения используйте блок «Пока».", id),
  ));
}

function checkRecursiveCalls({ graphs }) {
  const errors = [];
  const active = new Set();
  const done = new Set();

  function visit(fnId) {
    if (done.has(fnId) || !graphs.has(fnId)) return;
    active.add(fnId);
    const { nodes, diagnostic } = graphs.get(fnId);
    for (const [id, { block }] of nodes) {
      if (!block.type.startsWith("my-")) continue;
      const callee = block.type.slice(3);
      if (active.has(callee)) {
        errors.push(diagnostic("recursive-call", "Рекурсивный вызов без условия выхода.", id));
      } else visit(callee);
    }
    active.delete(fnId);
    done.add(fnId);
  }

  for (const id of graphs.keys()) visit(id);
  return errors;
}

function intersect(states) {
  const [first, ...rest] = states.filter(Boolean);
  return first && new Set([...first].filter((id) => rest.every((state) => state.has(id))));
}

function checkVariableInitialization({ graphs, variables }) {
  const errors = [];
  const activeCalls = new Set();

  function run(fnId, initial) {
    const graph = graphs.get(fnId);
    if (!graph?.root || activeCalls.has(fnId)) return initial;
    activeCalls.add(fnId);
    const returned = [];

    function read(id, initialized) {
      const { block, shape } = graph.nodes.get(id);
      for (const [name, port] of Object.entries(shape.inputs)) {
        if (port.type !== "flow") read(block.inputs[name].source.id, initialized);
      }
      if (block.type.startsWith("my-")) run(block.type.slice(3), initialized);
      if (!block.type.startsWith("variables-get-")) return;
      const variable = variables.get(block.type.slice("variables-get-".length));
      if (!initialized.has(variable.id)) {
        errors.push(graph.diagnostic("uninitialized-variable", `Переменная «${variable.name}» используется до инициализации.`, id));
      }
    }

    function flow(id, initialized) {
      if (!id) return initialized;
      const { block } = graph.nodes.get(id);
      const next = (port) => block.outputs[port]?.target?.id;
      read(id, initialized);
      if (block.type === endType) {
        returned.push(initialized);
        return;
      }
      if (block.type === "flow-conditions-ifThen") {
        return intersect([flow(next("then"), initialized), flow(next("else"), initialized)]);
      }
      if (block.type === "flow-loops-whileDo") {
        flow(next("start"), initialized);
        return flow(next("after"), initialized);
      }
      if (block.type.startsWith("variables-set-")) {
        initialized = new Set([...initialized, block.type.slice("variables-set-".length)]);
      }
      return flow(next("next"), initialized);
    }

    const final = graph.fn.fixed ? flow(graph.root, initial) : (read(graph.root, initial), initial);
    activeCalls.delete(fnId);
    return intersect([...returned, final]);
  }

  run("loop", run("setup", new Set()));
  return errors;
}

const graphChecks = [checkFunctionBoundaries, checkUnreachableBlocks, checkBlockReferences, checkPorts, checkCycles, checkRecursiveCalls];
const executionChecks = [checkVariableInitialization];

export function validateProgram(functions, variables) {
  const graphs = new Map(functions.map((fn) => [fn.id, graph(fn)]));
  const calls = new Set([...graphs.values()].flatMap(({ nodes }) =>
    [...nodes.values()].map(({ block }) => block.type).filter((type) => type.startsWith("my-")).map((type) => type.slice(3)),
  ));
  const context = { graphs, calls, variables: new Map(variables.map((variable) => [variable.id, variable])) };
  const errors = graphChecks.flatMap((check) => check(context));
  if (!errors.length) errors.push(...executionChecks.flatMap((check) => check(context)));
  return [...new Map(errors.map((error) => [JSON.stringify(error), error])).values()];
}
