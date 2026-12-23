import { createPortal } from "preact/compat";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";

export function contextPosition(event, keyboardAtTop = false) {
  event.preventDefault();
  event.stopPropagation();
  const trigger = event.currentTarget;
  if (event.clientX || event.clientY) return { trigger, x: event.clientX, y: event.clientY };
  const rect = trigger.getBoundingClientRect();
  return { trigger, x: rect.left, y: keyboardAtTop ? rect.top : rect.bottom };
}

export function ContextMenu({ menu, label, onClose, children }) {
  const panel = useRef(null);

  useLayoutEffect(() => {
    const element = panel.current;
    element.style.left = `${Math.max(0, Math.min(menu.x, window.innerWidth - element.offsetWidth))}px`;
    element.style.top = `${Math.max(0, Math.min(menu.y, window.innerHeight - element.offsetHeight))}px`;
    (element.querySelector("button:not(:disabled)") ?? element).focus({ preventScroll: true });
  }, [menu]);

  useEffect(() => {
    function dismiss(event) {
      if (!panel.current?.contains(event.target)) onClose();
    }
    function escape(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onClose();
      menu.trigger.focus({ preventScroll: true });
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", onClose);
    };
  }, [menu]);

  function navigate(event) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const buttons = [...panel.current.querySelectorAll("button:not(:disabled)")];
    if (!buttons.length) return;
    event.preventDefault();
    const current = buttons.indexOf(document.activeElement);
    const step = event.key === "ArrowUp" ? -1 : 1;
    const last = buttons.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? last
      : (current + step + buttons.length) % buttons.length;
    buttons[next].focus({ preventScroll: true });
  }

  return createPortal(
    <div ref={panel} className="python-editor-entry-menu" tabIndex={-1}
      role="group" aria-label={label} onKeyDown={navigate}
      onFocusOut={(event) => {
        if (event.relatedTarget && !panel.current?.contains(event.relatedTarget)) onClose();
      }}
      onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); }}>
      {children}
    </div>,
    document.body,
  );
}
