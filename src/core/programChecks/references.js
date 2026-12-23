import { namedPinReference } from "../data/blocks/pinCategory.js";

export function checkBlockReferences({ graphs, variables, pins }) {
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

export function checkCycles({ graphs }) {
  return [...graphs.values()].flatMap(({ cycles, diagnostic }) => [...cycles].map((id) =>
    diagnostic("graph-cycle", "Соединения образуют цикл. Для повторения используйте блок «Пока».", id),
  ));
}

export function checkRecursiveCalls({ graphs }) {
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
