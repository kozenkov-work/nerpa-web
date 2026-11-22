import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import { MAX_SCALE, MIN_SCALE, resetOrigin, resetZoom, view, zoomByStep } from "./view";

export default function PlaygroundToolbar({ playgroundRef }) {
  function zoom(direction) {
    const element = playgroundRef.current;
    if (element) zoomByStep(direction, element.clientWidth, element.clientHeight);
  }

  const { scale } = view.value;

  return (
    <div className="toolbar playground-toolbar" role="group" aria-label="Управление холстом">
      <ToolbarButton icon="current-location" label="Вернуть холст к началу координат" onClick={resetOrigin} />
      <ToolbarButton icon="zoom-reset" label="Вернуть масштаб 100%" onClick={resetZoom} />
      <ToolbarButton icon="zoom-out" label="Отдалить" disabled={scale <= MIN_SCALE} onClick={() => zoom(-1)} />
      <ToolbarButton icon="zoom-in" label="Приблизить" disabled={scale >= MAX_SCALE} onClick={() => zoom(1)} />
    </div>
  );
}
