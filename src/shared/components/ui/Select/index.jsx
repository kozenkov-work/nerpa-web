import { useSignal, useSignalEffect } from "@preact/signals";
import { useRef } from "preact/hooks";
import { createPortal } from "preact/compat";

import "./style.scss";

export default function Select({ value, options, onChange }) {
  const open = useSignal(false);
  const box = useSignal(null);
  const buttonRef = useRef(null);
  const current = options.find((option) => option.value === value);

  useSignalEffect(() => {
    if (!open.value) return;

    const onPointerDown = (event) => {
      if (buttonRef.current?.contains(event.target)) return;
      if (event.target.closest(".ui-select-menu")) return;
      open.value = false;
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") open.value = false;
    };

    let frame;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) {
        const menuHeight = 8 + options.length * 28 + Math.max(options.length - 1, 0) * 2;
        const below = rect.bottom + 4;
        const top = Math.round(below + menuHeight > window.innerHeight ? rect.top - 4 - menuHeight : below);
        const left = Math.round(rect.left);
        const width = Math.round(rect.width);
        const prev = box.peek();
        if (!prev || prev.top !== top || prev.left !== left || prev.width !== width) {
          box.value = { top, left, width };
        }
      }
      frame = requestAnimationFrame(place);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    place();

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  return (
    <>
      <button
        type="button"
        className="ui-select"
        ref={buttonRef}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={() => {
          box.value = null;
          open.value = !open.value;
        }}
      >
        <span>{current?.label}</span>
      </button>
      {open.value && box.value && createPortal(
        <div
          className="ui-select-menu"
          style={{ top: box.value.top, left: box.value.left, minWidth: box.value.width }}
        >
          {options.map((option) => (
            <button
              type="button"
              key={String(option.value)}
              className={option.value === value ? "active" : ""}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={() => {
                onChange(option.value);
                open.value = false;
              }}
            >
              {option.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
