import "./style.scss";
import { GRID_GAP } from "../../../consts/grid";

export default function Grid() {
  return (
    <div className="grid" style={{ "--grid-gap": `${GRID_GAP}px` }} />
  );
}
