import { inputTypeMismatch } from "../diagnostics.js";

export function checkPorts({ graphs }) {
  const errors = [];
  for (const { fn, nodes, resolved, diagnostic, bodyOutputs } of graphs.values()) {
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
          } else if (current.type !== port.type) {
            errors.push(diagnostic("broken-wire", "Изменился тип порта.", id, details));
          } else if (isInput) {
            const input = resolved[id].inputs[name];
            const output = resolved[edge.id].outputs[edge.output];
            if (input.conflict || output.conflict || input.type !== output.type) {
              const message = input.type === "T" || output.type === "T"
                ? "Конфликт типов в цепочке. Проверьте аргументы и добавьте блок «Преобразование»."
                : inputTypeMismatch(input.type, output.type);
              errors.push(diagnostic("type-mismatch", message, id, details));
            }
          }
        }
      }
    }
  }
  return errors;
}
