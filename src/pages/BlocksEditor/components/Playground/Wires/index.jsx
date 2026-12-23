import { useLayoutEffect } from "preact/hooks";
import blocksModel from "@/pages/BlocksEditor/models/BlocksModel";
import { For } from "@preact/signals/utils";
import Wire from "./Wire";
import wiresModel from "@/pages/BlocksEditor/models/WiresModel";
import { view } from "../view";

export default function Wires() {
  const positions = blocksModel.positions.value;
  const blocks = blocksModel.resolved.value;
  const offset = view.value;

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => wiresModel.measure());
    return () => cancelAnimationFrame(frame);
  }, [positions, blocks, offset]);

  return (
    <>
      <For each={wiresModel.wires}>
        {(wire) => <Wire key={wire.id} {...wire} />}
      </For>
      {wiresModel.tempWire.value && <Wire {...wiresModel.tempWire.value} />}
    </>
  );
}
