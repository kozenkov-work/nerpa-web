import { signal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { createPortal } from "preact/compat";

import "./style.scss";

const notices = signal([]);

function dismiss(id) {
  const notice = notices.value.find((item) => item.id === id);
  if (!notice) return;
  notices.value = notices.value.filter((item) => item.id !== id);
  notice.onDismiss?.();
}

export function notify({ title, description, details, duration = 4500, tone, onDismiss, onActivate }) {
  const id = crypto.randomUUID();
  notices.value = [{ id, title, description, details, duration, tone, onDismiss, onActivate }, ...notices.value];
  return () => dismiss(id);
}

function Notice({ notice }) {
  const timer = useRef(null);
  const started = useRef(0);
  const left = useRef(notice.duration);

  function arm(ms) {
    clearTimeout(timer.current);
    started.current = performance.now();
    left.current = ms;
    timer.current = setTimeout(() => dismiss(notice.id), ms);
  }

  useEffect(() => {
    if (!notice.duration) return;
    arm(notice.duration);
    return () => clearTimeout(timer.current);
  }, [notice.id]);

  function onMouseEnter() {
    if (!notice.duration || !timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    left.current -= performance.now() - started.current;
  }

  function onMouseLeave() {
    if (!notice.duration) return;
    if (left.current <= 0) dismiss(notice.id);
    else arm(left.current);
  }

  return (
    <div
      className={notice.tone === "error" ? "notice error" : "notice"}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="body">
        {notice.onActivate
          ? <button type="button" className="title notice-action" onClick={notice.onActivate}>{notice.title}</button>
          : <div className="title">{notice.title}</div>}
        {notice.description && <div className="description">{notice.description}</div>}
        {notice.details}
      </div>
      <button type="button" className="close" aria-label="Закрыть" onClick={() => dismiss(notice.id)}>
        ×
      </button>
    </div>
  );
}

export function Notifications() {
  if (!notices.value.length) return null;

  return createPortal(
    <div className="notifications" aria-live="polite">
      {notices.value.map((notice) => (
        <Notice key={notice.id} notice={notice} />
      ))}
    </div>,
    document.body,
  );
}
