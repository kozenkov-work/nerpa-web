import { computed } from "@preact/signals";
import { For } from "@preact/signals/utils";
import { useEffect, useRef } from "preact/hooks";

import PlaygroundBlock from "./PlaygroundBlock";

import "./style.scss";
import blocksModel from "../../models/BlocksModel";
import Wires from "./Wires";
import wiresModel from "../../models/WiresModel";
import Grid from "./Grid";
import { view } from "./view";

export default function Playground() {
  const playgroundRef = useRef(null);
  const drag = useRef(null);
  const offset = view.value;

  useEffect(() => {
    const element = playgroundRef.current;
    const onWheel = (event) => {
      event.preventDefault();
      view.value = {
        x: view.value.x - event.deltaX,
        y: view.value.y - event.deltaY,
      };
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event) {
    if (event.button !== 0 || event.target.closest(".block")) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      originX: view.value.x,
      originY: view.value.y,
    };
  }

  function onPointerMove(event) {
    const current = drag.current;
    if (!current) return;

    view.value = {
      x: current.originX + event.clientX - current.x,
      y: current.originY + event.clientY - current.y,
    };
  }

  function onPointerUp() {
    drag.current = null;
  }

  return (
    <div
      className="playground"
      ref={playgroundRef}
      onMouseMoveCapture={(event) => wiresModel.onWiring(event)}
      onMouseUp={(event) => wiresModel.onWiringEnded(event)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div
        className="world world-grid"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      >
        <Grid />
      </div>
      <Wires />
      <div
        className="world world-blocks"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      >
        <For
          each={computed(() =>
            Object.keys(blocksModel.blocks.value).map((id) => ({
              id,
              ...blocksModel.blocks.value[id],
            })),
          )}
        >
          {(block) => <PlaygroundBlock key={block.id} options={block} />}
        </For>
      </div>
    </div>
  );
}
