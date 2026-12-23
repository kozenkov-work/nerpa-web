import { useEffect } from "preact/hooks";
import { createPortal } from "preact/compat";

import Divider from "../Divider/index.jsx";
import "./style.scss";

export default function Modal({ title, onClose, width = 400, children }) {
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
        style={{ "--modal-width": `${width}px` }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="header">
          <div className="title">{title}</div>
          <button type="button" className="close" aria-label="Закрыть" onClick={onClose}>
            ×
          </button>
        </div>
        <Divider aria-hidden="true" />
        <div className="body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function ModalActions({ as: Element = "div", className, ...props }) {
  return <Element {...props} className={className ? `modal-actions ${className}` : "modal-actions"} />;
}
