export function getOutputRect(fromId, outputName) {
  return document.querySelector(
    `#block-${fromId} .outputs .connection#connection-${outputName} .circle`,
  )?.getBoundingClientRect();
}

export function centerInPlayground(rect, playgroundRect) {
  return {
    x: rect.left + rect.width / 2 - playgroundRect.left,
    y: rect.top + rect.height / 2 - playgroundRect.top,
  };
}

export function measureWires(blocks, playgroundRect) {
  return Object.keys(blocks)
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
            type: outputs[outputName].conflict || blocks[target.id]?.inputs[target.input]?.conflict
              ? "conflict" : outputs[outputName].type,
            from: centerInPlayground(fromRect, playgroundRect),
            to: centerInPlayground(toRect, playgroundRect),
          };
        }),
      ];
    }, [])
    .filter((wire) => !!wire);
}
