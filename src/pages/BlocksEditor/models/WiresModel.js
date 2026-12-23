import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import blocksModel from "./BlocksModel.js";
import { centerInPlayground, getOutputRect, measureWires } from "./wireGeometry.js";

const WiresModel = createModel(() => {
  const wires = signal([]);
  const tempWire = signal(null);

  function measure() {
    const blocks = blocksModel.resolved.value;
    const playgroundRect = document.querySelector(".playground")?.getBoundingClientRect();
    if (!playgroundRect) return;

    wires.value = measureWires(blocks, playgroundRect);

    const active = tempWire.value;
    if (!active) return;

    const rect = getOutputRect(active.fromId, active.outputName);
    tempWire.value = rect ? { ...active, from: centerInPlayground(rect, playgroundRect) } : null;
  }

  return {
    wires,
    measure,
    tempWire,
    onWiringStarted(event, fromId, outputName) {
      event.preventDefault();

      const playgroundRect = document
        .querySelector(".playground")
        .getBoundingClientRect();
      const rect = event.currentTarget
        .querySelector(".circle")
        .getBoundingClientRect();
      const point = centerInPlayground(rect, playgroundRect);

      tempWire.value = {
        fromId,
        outputName,
        type: blocksModel.resolved.value[fromId].outputs[outputName].type,
        to: point,
        from: point,
      };
    },
    onWiringEnded(event, toId, inputName) {
      if (!tempWire.value) return;

      event.preventDefault();

      if (!toId) {
        blocksModel.connect(tempWire.value.fromId, tempWire.value.outputName, null, null);
        tempWire.value = null;
        return;
      }

      blocksModel.connect(
        tempWire.value.fromId,
        tempWire.value.outputName,
        toId,
        inputName,
      );
      tempWire.value = null;
    },
    onWiring(event) {
      if (!tempWire.value) return;

      event.stopPropagation();

      const rect = event.currentTarget.getBoundingClientRect();
      tempWire.value = {
        ...tempWire.value,
        to: {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        },
      };
    },
  };
});

const wiresModel = new WiresModel();

export default wiresModel;
