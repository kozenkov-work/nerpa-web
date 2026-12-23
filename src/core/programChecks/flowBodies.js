import { endOfConditionType, endOfLoopType, ifType, whileType } from "./blockTypes.js";

export function checkFlowBodies({ graphs }) {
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
          id = checkCondition(id);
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

    function checkCondition(id) {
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
      if (block.type === ifType) checkCondition(id);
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
