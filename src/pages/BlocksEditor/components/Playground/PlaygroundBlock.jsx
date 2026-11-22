import { computed } from "@preact/signals";
import { useResizing } from "../../hooks/useResizingNew";
import Block from "../Block";
import { useRef, useEffect } from "preact/hooks";
import blocksModel from "../../models/BlocksModel";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "../../../../models/ProjectsModel.js";
import { hasActiveError } from "../../models/ErrorsModel";
import { blocks } from "@/core/data/blocks";
import wiresModel from "../../models/WiresModel";
import { useComputed } from "@preact/signals";
import { view } from "./view";

const getScale = () => view.value.scale;

export default function PlaygroundBlock({ options, position, onXChange }) {
  const x = useComputed(() => blocksModel.positions.value[options.id].x)
  const { handleRef: xRef} = useResizing({
    signal: computed(() => blocksModel.positions.value[options.id].x),
    getScale,
    eventProperty: "clientX",
    onResize: (x) => {
      blocksModel.move('x', options.id, x)
    },
  });

  const y = useComputed(() => blocksModel.positions.value[options.id].y)
  const { handleRef: yRef} = useResizing({
    signal: y,
    getScale,
    eventProperty: "clientY",
    onResize: (y) => {
      blocksModel.move('y', options.id, y)
    },
  });

  return (
    <Block
      {...options}
      type={options.type}
      hasError={hasActiveError(projectsModel.currentId.value, functionsModel.activeId.value, options.id)}
      style={{ top: y.value, left: x.value }}
      forwardedRef={(element) => {
        xRef.current = element;
        yRef.current = element;
      }}
      key={options.id}
      onRemove={() => blocksModel.remove(options.id)}
      onUpdate={(patch) => blocksModel.update(options.id, patch)}
      onInputMouseUp={(event, inputName) => wiresModel.onWiringEnded(event, options.id, inputName)}
      onOutputMouseDown={(event, outputName) => wiresModel.onWiringStarted(event, options.id, outputName)}
    />
  );
}
