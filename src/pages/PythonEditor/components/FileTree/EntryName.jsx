import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { TextInput } from "@/shared/components/ui/Input";

export function EntryName({ name = "", label, placeholder, onCommit, onClose }) {
  const input = useRef(null);
  const closed = useRef(false);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    input.current.focus();
    input.current.select();
  }, []);

  function close() {
    closed.current = true;
    onClose();
  }

  function commit(value) {
    if (closed.current) return;
    if (value.trim()) {
      const result = onCommit(value);
      if (result.error) {
        setError(result.error);
        return;
      }
    }
    close();
  }

  return (
    <span className="python-editor-entry-name" onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()} onContextMenu={(event) => event.stopPropagation()}>
      <TextInput ref={input} aria-label={label} message={error} status={error ? "error" : undefined} placeholder={placeholder}
        defaultValue={name} onInput={() => setError("")}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.isComposing || (event.key !== "Escape" && event.key !== "Enter")) return;
          event.preventDefault();
          event.stopPropagation();
          if (event.key === "Escape") close();
          else commit(event.currentTarget.value);
        }} />
    </span>
  );
}
