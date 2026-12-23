import Input from "@/shared/components/ui/Input";
import Select from "@/shared/components/ui/Select";

export function BlockField({ field, value, onChange }) {
  if (!field.options) {
    return <Input label={field.label} type={field.type} step={field.step} value={value} onInput={(event) => onChange(event.currentTarget.value)} />;
  }
  const control = <Select value={field.normalize ? field.normalize(value) : value} options={field.options} onChange={onChange} />;
  return field.label ? <label>{field.label}{control}</label> : control;
}
