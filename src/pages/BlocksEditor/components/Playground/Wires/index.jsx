import { useLayoutEffect } from "preact/hooks";
import blocksModel from "../../../models/BlocksModel";
import { For } from "@preact/signals/utils";
import Wire from "./Wire";
import wiresModel from "../../../models/WiresModel";
import { view } from "../view";

export default function Wires() {
  const positions = blocksModel.positions.value;
  const blocks = blocksModel.blocks.value;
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
