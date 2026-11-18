import { useEffect } from "preact/hooks";
import { createPortal } from "preact/compat";

import "./style.scss";

export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="modal" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="header">
          <div className="title">{title}</div>
          <button type="button" className="close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
