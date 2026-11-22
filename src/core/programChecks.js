import { blockShape, createDiagnostic, diagnosticLocation, inputTypeMismatch } from "./diagnostics.js";
import { collectPins, namedPinReference } from "./data/blocks/pinCategory.js";
import { hasFunctionFlow } from "./data/blocks/signature.js";

const startType = "flow-functions-start";
const endType = "flow-functions-end";
const whileType = "flow-loops-whileDo";
const endOfLoopType = "flow-loops-endOfLoop";
const ifType = "flow-conditions-ifThen";
const endOfConditionType = "flow-conditions-endOfCondition";

function isFlowCall(block) {
  return block?.type.startsWith("my-") && block.outputs.next?.type === "flow";
}

function graph(fn) {
  const blocks = fn.blocks;
  const entries = Object.entries(blocks);
  const starts = entries.filter(([, block]) => block.type === startType).map(([id]) => id);
  const ends = entries.filter(([, block]) => block.type === endType).map(([id]) => id);
  const withFlow = hasFunctionFlow(fn);
  const root = withFlow ? starts[0] : ends[0];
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
      if (!input?.source || shape.inputs[name].type === "flow") continue;
      const sourceId = input.source.id;
      if ((withFlow && sourceId === root) || isFlowCall(blocks[sourceId])) continue;
      visit(sourceId);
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
  return { fn, entries, starts, ends, root, missingStart, nodes, cycles, diagnostic, conditionEnds: new Map(), bodyOutputs: new Set() };
}

function checkFunctionBoundaries({ graphs, calls }) {
  const errors = [];
  for (const { fn, entries, starts, ends, missingStart, diagnostic } of graphs.values()) {
    if (missingStart) {
      errors.push(diagnostic("missing-start", "Нет блока «Начало функции».", missingStart));
    }
    if (!fn.fixed && (entries.length || calls.has(fn.id))) {
      if (hasFunctionFlow(fn) && !starts.length) {
        errors.push(diagnostic("missing-start", "Нет блока «Начало функции».", entries[0]?.[0]));
      }
      if (!ends.length) {
        const message = hasFunctionFlow(fn)
          ? "Нет блока «Конец функции»."
          : "Нет блока «Конец функции», который возвращает результат.";
        errors.push(diagnostic("missing-end", message, entries[0]?.[0]));
      }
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

function checkFlowBodies({ graphs }) {
  const errors = [];

  for (const { nodes, diagnostic, conditionEnds, bodyOutputs } of graphs.values()) {
    const checked = new Set();
    const ownedEnds = new Set();

    function walk(id, port, endType) {
      const path = new Set();
      while (!path.has(id)) {
        path.add(id);
        const edge = nodes.get(id).block.outputs?.[port]?.target;
        if (!edge) return { id, port, empty: true };
        const node = nodes.get(edge.id);
        if (!node?.shape) return {};
        if (node.block.type === endType) return { end: edge };

        id = edge.id;
        if (node.block.type === ifType) {
          id = checkCondition(id, node.block);
          if (!id) return {};
        } else if (node.block.type === whileType) {
          port = "after";
          continue;
        } else if (node.shape.outputs?.next?.type !== "flow" || node.block.type === endOfConditionType) {
          return { id };
        }
        port = "next";
      }
      return {};
    }

    function report(result, kind, label) {
      if (!result.id) return;
      const port = result.port && { side: "outputs", port: result.port };
      if (result.empty) bodyOutputs.add(`${result.id}:${result.port}`);
      errors.push(diagnostic(
        result.empty ? `empty-${kind}-output` : `missing-${kind}-end`,
        result.empty ? `Не подключён выход. ${label}` : label,
        result.id,
        port || undefined,
      ));
    }

    function checkCondition(id, block) {
      if (checked.has(id)) return conditionEnds.get(id);
      checked.add(id);
      const branches = ["then", "else"].map((port) => {
        const result = walk(id, port, endOfConditionType);
        if (!result.end) {
          report(result, "condition", "Ветка «Если» должна заканчиваться блоком «Конец условия».");
        } else if (result.end.input !== port) {
          errors.push(diagnostic("condition-branch-mismatch", "Подключите ветку к одноимённому входу блока «Конец условия».", result.end.id, { side: "inputs", port: result.end.input }));
        }
        return result.end;
      });
      for (const end of branches) if (end) ownedEnds.add(end.id);
      const [thenEnd, elseEnd] = branches;
      if (!thenEnd || !elseEnd) return;
      if (thenEnd.id !== elseEnd.id) {
        errors.push(diagnostic("missing-condition-end", "Обе ветки «Если» должны заканчиваться одним блоком «Конец условия».", id));
        return;
      }
      if (thenEnd.input !== "then" || elseEnd.input !== "else") return;
      conditionEnds.set(id, thenEnd.id);
      return thenEnd.id;
    }

    for (const [id, { block }] of nodes) {
      if (block.type === ifType) checkCondition(id, block);
      if (block.type === whileType && block.outputs?.start?.target) {
        const result = walk(id, "start", endOfLoopType);
        if (!result.end) report(result, "loop", "Тело «Пока» должно заканчиваться блоком «Конец цикла».");
      }
    }
    for (const [id, { block }] of nodes) {
      if (block.type === endOfConditionType && !ownedEnds.has(id)) {
        errors.push(diagnostic("unexpected-condition-end", "Блок «Конец условия» должен завершать ветки блока «Если».", id));
      }
    }
  }
  return errors;
}

function checkPorts({ graphs }) {
  const errors = [];
  for (const { fn, nodes, diagnostic, bodyOutputs } of graphs.values()) {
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
            if (!isInput && bodyOutputs.has(`${id}:${name}`)) continue;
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

function checkBlockReferences({ graphs, variables, pins }) {
  const errors = [];
  for (const { nodes, diagnostic } of graphs.values()) {
    for (const [id, { block, shape }] of nodes) {
      const variable = /^variables-(?:get|set)-(.+)$/.exec(block.type)?.[1];
      const called = block.type.startsWith("my-") ? block.type.slice(3) : null;
      const pinReference = namedPinReference(block.type);
      const pin = pinReference && pins.get(pinReference.id);
      if (variable && (!variables.has(variable) || !shape)) {
        errors.push(diagnostic("unknown-variable", "Блок ссылается на недоступную переменную.", id));
      } else if (called && (!graphs.has(called) || !shape)) {
        errors.push(diagnostic("unknown-function", "Блок вызывает недоступную функцию.", id));
      } else if (pinReference && !pin) {
        errors.push(diagnostic("unknown-pin", "Пин не найден. Верните его блок инициализации.", id));
      } else if (pin && pin.direction !== pinReference.direction) {
        const operation = pinReference.direction === "read" ? "чтения" : "записи";
        errors.push(diagnostic("pin-mode-mismatch", `Для ${operation} этого пина измените его режим в блоке инициализации.`, id));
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
    const resultKeys = new Map([...graph.nodes]
      .filter(([, { block }]) => isFlowCall(block))
      .map(([id]) => [id, Symbol(id)]));

    function read(id, initialized, fromFlow = false) {
      if (!fromFlow && isFlowCall(graph.fn.blocks[id])) {
        if (!initialized.has(resultKeys.get(id))) {
          errors.push(graph.diagnostic("uninitialized-call-result", "Результат доступен после выполнения вызова по потоку.", id));
        }
        return;
      }
      const { block, shape } = graph.nodes.get(id);
      for (const [name, port] of Object.entries(shape.inputs)) {
        if (port.type !== "flow") read(block.inputs[name].source.id, initialized);
      }
      if (block.type.startsWith("my-") && !fromFlow) run(block.type.slice(3), initialized);
      if (!block.type.startsWith("variables-get-")) return;
      const variable = variables.get(block.type.slice("variables-get-".length));
      if (!initialized.has(variable.id)) {
        errors.push(graph.diagnostic("uninitialized-variable", `Переменная «${variable.name}» используется до инициализации.`, id));
      }
    }

    function flow(id, initialized, stopAt) {
      if (!id || id === stopAt) return initialized;
      const { block } = graph.nodes.get(id);
      const next = (port) => block.outputs[port]?.target?.id;
      read(id, initialized, true);
      if (block.type === endType) {
        returned.push(initialized);
        return;
      }
      if (block.type === ifType) {
        const end = graph.conditionEnds.get(id);
        const branches = ["then", "else"].map((port) => flow(next(port), initialized, end));
        return flow(graph.nodes.get(end).block.outputs.next.target.id, intersect(branches), stopAt);
      }
      if (block.type === whileType) {
        flow(next("start"), initialized, stopAt);
        return flow(next("after"), initialized, stopAt);
      }
      if (block.type.startsWith("variables-set-")) {
        initialized = new Set([...initialized, block.type.slice("variables-set-".length)]);
      }
      if (isFlowCall(block)) {
        initialized = new Set(run(block.type.slice(3), initialized));
        initialized.add(resultKeys.get(id));
      }
      return flow(next("next"), initialized, stopAt);
    }

    const final = hasFunctionFlow(graph.fn) ? flow(graph.root, initial) : (read(graph.root, initial), initial);
    activeCalls.delete(fnId);
    const result = intersect([...returned, final]);
    for (const key of resultKeys.values()) result?.delete(key);
    return result;
  }

  run("loop", run("setup", new Set()));
  return errors;
}

const graphChecks = [checkFunctionBoundaries, checkUnreachableBlocks, checkBlockReferences, checkFlowBodies, checkPorts, checkCycles, checkRecursiveCalls];
const executionChecks = [checkVariableInitialization];

export function validateProgram(functions, variables) {
  return analyzeProgram(functions, variables).diagnostics;
}

export function analyzeProgram(functions, variables, pins = collectPins(functions)) {
  const graphs = new Map(functions.map((fn) => [fn.id, graph(fn)]));
  const calls = new Set([...graphs.values()].flatMap(({ nodes }) =>
    [...nodes.values()].map(({ block }) => block.type).filter((type) => type.startsWith("my-")).map((type) => type.slice(3)),
  ));
  const context = { graphs, calls, pins, variables: new Map(variables.map((variable) => [variable.id, variable])) };
  const errors = graphChecks.flatMap((check) => check(context));
  if (!errors.length) errors.push(...executionChecks.flatMap((check) => check(context)));
  return {
    diagnostics: [...new Map(errors.map((error) => [JSON.stringify(error), error])).values()],
    conditionEnds: new Map([...graphs].map(([id, graph]) => [id, graph.conditionEnds])),
  };
}
