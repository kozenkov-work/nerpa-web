import { signal } from "@preact/signals";
import { createModel } from "@preact/signals";
import blocksModel from "./BlocksModel";

const WiresModel = createModel(() => {
  const wires = signal([]);
  const tempWire = signal(null);

  function getOutputRect(fromId, outputName) {
    return document.querySelector(
      `#block-${fromId} .outputs .connection#connection-${outputName} .circle`,
    )?.getBoundingClientRect();
  }

  function centerInPlayground(rect, playgroundRect) {
    return {
      x: rect.left + rect.width / 2 - playgroundRect.left,
      y: rect.top + rect.height / 2 - playgroundRect.top,
    };
  }

  function measure() {
    const blocks = blocksModel.blocks.value;
    const playgroundRect = document.querySelector(".playground")?.getBoundingClientRect();
    if (!playgroundRect) return;

    wires.value = Object.keys(blocks)
      .reduce((wires, fromId) => {
        const outputs = blocks[fromId].outputs;

        return [
          ...wires,
          ...Object.keys(outputs).map((outputName) => {
            const target = outputs[outputName].target;

            if (!target?.id) return null;

            const fromRect = getOutputRect(fromId, outputName);
            const toRect = document
              .querySelector(
                `#block-${target.id} .inputs .connection#connection-${target.input} .circle`,
              )
              ?.getBoundingClientRect();
            if (!fromRect || !toRect) return null;

            return {
              id: `${fromId} ${outputName}`,
              type: blocks[fromId].outputs[outputName].type,
              from: centerInPlayground(fromRect, playgroundRect),
              to: centerInPlayground(toRect, playgroundRect),
            };
          }),
        ];
      }, [])
      .filter((wire) => !!wire);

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
        type: blocksModel.blocks.value[fromId].outputs[outputName].type,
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
