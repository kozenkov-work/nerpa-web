import { useEffect, useRef } from "preact/hooks";
import "./style.scss";
import { useSignal } from "@preact/signals";
import { GRID_GAP } from "../../../consts/grid";

export default function Grid() {
  const gridRef = useRef(null);

  const horizontalLinesNum = useSignal(0);
  const verticalLinesNum = useSignal(0);

  useEffect(() => {
    const playground = gridRef.current
      .closest(".playground")
      .getBoundingClientRect();

    console.log(playground);

    horizontalLinesNum.value = Math.floor(playground.height / GRID_GAP);
    verticalLinesNum.value = Math.floor(playground.width / GRID_GAP);
  });

  return (
    <div className="grid" ref={gridRef}>
      <div className="lines horizontal">
        {new Array(horizontalLinesNum.value).fill(null).map(() => (
          <div className="line"></div>
        ))}
      </div>
      <div className="lines vertical">
        {new Array(verticalLinesNum.value).fill(null).map(() => (
          <div className="line"></div>
        ))}
      </div>
    </div>
  );
}
