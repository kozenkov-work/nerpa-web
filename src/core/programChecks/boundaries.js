import { hasFunctionFlow } from "../data/blocks/signature.js";

export function checkFunctionBoundaries({ graphs, calls }) {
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

export function checkUnreachableBlocks({ graphs }) {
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
