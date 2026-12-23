import { hasFunctionFlow } from "../data/blocks/signature.js";
import { endType, ifType, isFlowCall, whileType } from "./blockTypes.js";

function intersect(states) {
  const [first, ...rest] = states.filter(Boolean);
  return first && new Set([...first].filter((id) => rest.every((state) => state.has(id))));
}

export function checkVariableInitialization({ graphs, variables }) {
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
