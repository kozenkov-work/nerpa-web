import { signal, computed } from "@preact/signals";
import { createModel } from "@preact/signals";
import blocksModel from "./BlocksModel";
import { blocks } from "../../../core/data/blocks";

const WiresModel = createModel(() => {
  const wires = computed(() => {
    const { blocks: blocksSignal, positions: positionsSignal } = blocksModel;
    const blocks = blocksSignal.value;
    const positions = positionsSignal.value;

    return Object.keys(blocks)
      .reduce((wires, fromId) => {
        const outputs = blocks[fromId].outputs;

        return [
          ...wires,
          ...Object.keys(outputs).map((outputName) => {
            const target = outputs[outputName].target;

            if (!target?.id) return null;

            const fromRect = document
              .querySelector(
                `#block-${fromId} .outputs .connection#${outputName} .circle`,
              )
              ?.getBoundingClientRect();
            const toRect = document
              .querySelector(
                `#block-${target.id} .inputs .connection#${target.input} .circle`,
              )
              .getBoundingClientRect();
            const playgroundRect = document
              .querySelector(".playground")
              .getBoundingClientRect();

            return {
              id: `${fromId} ${target.id}`,
              from: {
                x: fromRect.left + fromRect.width / 2 - playgroundRect.left,
                y: fromRect.top + fromRect.height / 2 - playgroundRect.top,
              },
              to: {
                x: toRect.left + toRect.width / 2 - playgroundRect.left,
                y: toRect.top + toRect.height / 2 - playgroundRect.top,
              },
            };
          }),
        ];
      }, [])
      .filter((wire) => !!wire);
  });

  const tempWire = signal(null);

  return {
    wires,
    tempWire,
    onWiringStarted(event, fromId, outputName) {
      event.preventDefault();

      blocksModel.connect(fromId, outputName, null, null);

      const playgroundRect = document
        .querySelector(".playground")
        .getBoundingClientRect();
      const rect = event.currentTarget
        .querySelector(".circle")
        .getBoundingClientRect();
      const x = rect.left + rect.width / 2 - playgroundRect.left;
      const y = rect.top + rect.height / 2 - playgroundRect.top;

      tempWire.value = {
        fromId,
        outputName,
        to: {
          x,
          y,
        },
        from: {
          x,
          y,
        },
      };
    },
    onWiringEnded(event, toId, inputName) {
      if (!tempWire.value) return;

      event.preventDefault();

      if (!toId) {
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
