import { forwardRef } from "preact/compat";
import { useId, useRef, useState } from "preact/hooks";
import "./style.scss";

const InputField = forwardRef(function InputField({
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

export const TextInput = forwardRef(function TextInput(props, ref) {
  return <InputField {...props} type="text" ref={ref} />;
});

export const NumberInput = forwardRef(function NumberInput({
  value, onFocus, onBeforeInput, onInput, onBlur, placeholder = "0", ...props
}, ref) {
  const replaceZero = useRef(false);
  const [draft, setDraft] = useState(null);
  const controlled = value != null;

  return (
    <InputField {...props} ref={ref} type="number" placeholder={placeholder}
      {...(controlled ? { value: draft?.base === value ? draft.text : value } : {})}
      onFocus={(event) => {
        replaceZero.current = event.currentTarget.value === "0";
        onFocus?.(event);
      }}
      onBeforeInput={(event) => {
        onBeforeInput?.(event);
        if (event.defaultPrevented) return;
        const input = event.currentTarget;
        // Number inputs lack portable selection APIs. Keep zero valid for form
        // submission until the first insertion, including paste and mobile input.
        if (replaceZero.current && input.value === "0" && event.inputType?.startsWith("insert")
          && !input.readOnly && !input.disabled) {
          input.value = "";
        }
        replaceZero.current = false;
      }}
      onInput={(event) => {
        replaceZero.current = false;
        const input = event.currentTarget;
        if (!Number.isFinite(input.valueAsNumber) || !input.validity.valid) {
          // The browser holds incomplete signs and decimal separators internally.
          if (controlled) setDraft({ base: value, text: input.value });
          return;
        }
        setDraft(null);
        onInput?.(event);
      }}
      onBlur={(event) => {
        replaceZero.current = false;
        if (controlled && (draft || event.currentTarget.value === "")) {
          event.currentTarget.value = value;
          setDraft(null);
        }
        onBlur?.(event);
      }}
    />
  );
});

export default forwardRef(function Input(props, ref) {
  const Field = props.type === "number" ? NumberInput : InputField;
  return <Field {...props} ref={ref} />;
});
