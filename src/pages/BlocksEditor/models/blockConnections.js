import { inferBlockTypes } from "../../../core/inferBlockTypes.js";
import { variableTypes } from "../../../core/consts/valueTypes.js";
import { signature } from "../../../core/data/blocks/signature.js";
import { createDiagnostic, diagnosticLocation, inputTypeMismatch } from "../../../core/diagnostics.js";
import projectsModel from "../../../models/ProjectsModel.js";
import { dispatch } from "../domainBus.js";
import { publishDiagnostic } from "../reportError.js";

export function disconnect(blocks, fromId, outputName) {
  const from = blocks[fromId];
  const output = from.outputs[outputName];
  const target = output.target;
  if (!target) return;
  const to = blocks[target.id];
  const input = to?.inputs?.[target.input];
  if (input?.source?.id === fromId && input.source.output === outputName) {
    blocks[target.id] = { ...to, inputs: { ...to.inputs, [target.input]: { ...input, source: null } } };
  }
  const current = blocks[fromId];
  blocks[fromId] = { ...current, outputs: { ...current.outputs, [outputName]: { ...output, target: null } } };
}

export function connectBlocks(blocks, fromId, outputName, toId, inputName, cause = "user") {
  let diagnostic;
  const result = dispatch(
    { type: "block:connect", cause, fromId, outputName, toId, inputName },
    () => {
      const current = blocks.value;
      const output = current[fromId]?.outputs[outputName];
      const to = current[toId];
      const input = to?.inputs[inputName];
      if (!output || (toId && !input)) return null;

      if (!toId && !output.target) return null;

      const next = { ...current };
      disconnect(next, fromId, outputName);
      if (toId) {
        const source = next[toId].inputs[inputName].source;
        if (source && next[source.id]?.outputs[source.output]) disconnect(next, source.id, source.output);
        const resolved = inferBlockTypes(next);
        const resolvedOutput = resolved[fromId].outputs[outputName];
        const resolvedInput = resolved[toId].inputs[inputName];
        const offered = resolvedOutput.allowed ?? [resolvedOutput.type];
        const accepted = resolvedInput.allowed ?? [resolvedInput.type];
        if (!offered.some((type) => accepted.includes(type))) {
          const names = (types) => types.map((type) => variableTypes[type] ?? "Поток").join(", ");
          const message = !offered.length || !accepted.length
            ? "Сначала устраните конфликт типов в цепочке."
            : inputTypeMismatch(names(accepted), names(offered));
          const hint = ![...offered, ...accepted].includes("flow") && offered.some((t) => t !== "none")
            ? " Используйте блок «Преобразование»." : "";
          diagnostic = createDiagnostic("type-mismatch", message + hint,
            diagnosticLocation(signature.value, toId, to, { side: "inputs", port: inputName }));
          return null;
        }
        const toBlock = next[toId];
        next[toId] = {
          ...toBlock,
          inputs: {
            ...toBlock.inputs,
            [inputName]: { ...toBlock.inputs[inputName], source: { id: fromId, output: outputName } },
          },
        };
        const from = next[fromId];
        next[fromId] = {
          ...from,
          outputs: { ...from.outputs, [outputName]: { ...output, target: { id: toId, input: inputName } } },
        };
      }

      blocks.value = next;
      if (!toId) return { type: "block:disconnected", cause, fromId, outputName };
      return { type: "block:connected", cause, fromId, outputName, toId, inputName };
    },
  );
  if (diagnostic) publishDiagnostic(projectsModel.currentId.value, "editor", diagnostic);
  return result;
}
