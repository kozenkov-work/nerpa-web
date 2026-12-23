import { forwardRef } from "preact/compat";
import { useId } from "preact/hooks";
import "./style.scss";

export default forwardRef(function Input({
  label,
  message,
  status,
  actions,
  id,
  className,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}, ref) {
  const generatedId = useId();
  const fieldId = id ?? (label || message ? generatedId : undefined);
  const messageId = message ? `${fieldId}-message` : undefined;
  const input = (
    <input {...props} ref={ref} id={fieldId} className={className ? `ui-input ${className}` : "ui-input"}
      aria-describedby={[describedBy, messageId].filter(Boolean).join(" ") || undefined}
      aria-invalid={invalid ?? (status === "error" ? true : undefined)} />
  );

  if (!label && message === undefined && !actions && !status) return input;
  return (
    <span className="ui-field" data-status={status}>
      {label && <label className="ui-field-label" htmlFor={fieldId}>{label}</label>}
      {actions ? (
        <span className="ui-input-control">
          {input}
          <span className="ui-input-actions">{actions}</span>
        </span>
      ) : input}
      {message && (
        <span id={messageId} className="ui-field-message" role={status === "error" ? "alert" : "status"}>
          {message}
        </span>
      )}
    </span>
  );
});
