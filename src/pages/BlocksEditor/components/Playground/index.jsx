import { computed } from "@preact/signals";
import { For } from "@preact/signals/utils";
import { useEffect, useRef } from "preact/hooks";

import PlaygroundBlock from "./PlaygroundBlock";

import "./style.scss";
import blocksModel from "../../models/BlocksModel";
import Wires from "./Wires";
import wiresModel from "../../models/WiresModel";
import Grid from "./Grid";
import { view, zoomAt } from "./view";

export default function Playground({ playgroundRef }) {
  const drag = useRef(null);
  const { x, y, scale } = view.value;
  const transform = `translate(${x}px, ${y}px) scale(${scale})`;

  useEffect(() => {
    const element = playgroundRef.current;
    const onWheel = (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1;
      const rect = element.getBoundingClientRect();
      view.value = zoomAt(
        view.value,
        event.clientX - rect.left,
        event.clientY - rect.top,
        event.deltaY * unit,
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event) {
    if (event.button !== 0 || event.target.closest(".block")) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event) {
    const current = drag.current;
    if (!current) return;

    const camera = view.value;
    view.value = {
      ...camera,
      x: camera.x + event.clientX - current.x,
      y: camera.y + event.clientY - current.y,
    };
    drag.current = { x: event.clientX, y: event.clientY };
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
        style={{ transform }}
      >
        <Grid />
      </div>
      <Wires />
      <div
        className="world world-blocks"
        style={{ transform }}
      >
        <For
          each={computed(() =>
            Object.keys(blocksModel.resolved.value).map((id) => ({
              id,
              ...blocksModel.resolved.value[id],
            })),
          )}
        >
          {(block) => <PlaygroundBlock key={block.id} options={block} />}
        </For>
      </div>
    </div>
  );
}
