import { signal } from "@preact/signals";

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 2;
export const view = signal({ x: 0, y: 0, scale: 1 });

export function resetOrigin() {
  const current = view.value;
  if (current.x !== 0 || current.y !== 0) view.value = { ...current, x: 0, y: 0 };
}

export function resetZoom() {
  const current = view.value;
  if (current.scale !== 1) view.value = { ...current, scale: 1 };
}

export function zoomByStep(direction, width, height) {
  view.value = zoomAt(view.value, width / 2, height / 2, -direction * 120);
}

export function zoomAt(current, x, y, delta) {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current.scale * Math.exp(-delta * 0.0015)));
  if (scale === current.scale) return current;

  const ratio = scale / current.scale;
  return {
    x: x + (current.x - x) * ratio,
    y: y + (current.y - y) * ratio,
    scale,
  };
}
