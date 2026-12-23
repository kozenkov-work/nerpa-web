import { wireColors } from "@/core/data/colors";

export default function Wire({ from, to, type }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const minHandle = Math.min(Math.hypot(dx, dy) / 2, 64);
  const handle = Math.max(Math.abs(dx) / 2, minHandle);
  const d = `M ${from.x} ${from.y} C ${from.x + handle} ${from.y}, ${to.x - handle} ${to.y}, ${to.x} ${to.y}`;

  return (
    <svg className="wire">
      <path d={d} fill="none" stroke={wireColors[type]} stroke-width={2} stroke-linecap="round" />
    </svg>
  );
}
