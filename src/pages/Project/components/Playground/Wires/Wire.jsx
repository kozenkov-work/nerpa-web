import { wireColors } from "@/core/data/colors";

export default function Wire({ from, to, type }) {
  const handle = Math.max(Math.abs(to.x - from.x) * 0.5, 64);
  const d = `M ${from.x} ${from.y} C ${from.x + handle} ${from.y}, ${to.x - handle} ${to.y}, ${to.x} ${to.y}`;

  return (
    <svg className="wire">
      <path d={d} fill="none" stroke={wireColors[type]} stroke-width={2} stroke-linecap="round" />
    </svg>
  );
}
