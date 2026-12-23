import { NumberInput, TextInput } from "@/shared/components/ui/Input";
import Select from "@/shared/components/ui/Select";

export function BlockField({ field, value, onChange, target }) {
  if (!field.options) {
    const Field = field.type === "number" ? NumberInput : TextInput;
    return <Field {...target} label={field.label} step={field.step} value={value} onInput={(event) => {
      if (onChange(event.currentTarget.value)?.ok === false) event.currentTarget.value = value;
    }} />;
  }
  const control = <Select value={field.normalize ? field.normalize(value) : value} options={field.options} onChange={onChange} />;
  return field.label ? <label {...target}>{field.label}{control}</label> : control;
}
