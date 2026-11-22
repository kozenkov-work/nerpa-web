import { getBlockDefinition } from "@/core/data/blocks/index";
import { namedPinReference } from "@/core/data/blocks/pinCategory";
import Input from "@/shared/components/ui/Input";
import Select from "@/shared/components/ui/Select";
import functionsModel from "../../models/FunctionsModel";
import Connection from "./Connection";
import "./style.scss";

function BlockField({ field, value, onChange }) {
  const control = field.options ? (
    <Select value={field.normalize ? field.normalize(value) : value} options={field.options} onChange={onChange} />
  ) : (
    <Input type={field.type} value={value} onInput={(event) => onChange(event.currentTarget.value)} />
  );
  return field.label ? <label>{field.label}{control}</label> : control;
}

export default function Block({
  type,
  children,
  style,
  forwardedRef,
  onClick,
  onRemove,
  onUpdate,
  hasError = false,
  onOutputMouseDown = () => { },
  onInputMouseUp = () => { },
  id = "",
  ...contentProps
}) {
  const block = getBlockDefinition(type) || { label: type, inputs: contentProps.inputs, outputs: contentProps.outputs };
  const reference = namedPinReference(type);
  let label = block.label;
  if (reference) {
    const pin = functionsModel.pins.value.get(reference.id);
    label = pin ? `${block.label} «${pin.name || `GPIO ${pin.number}`}»` : `${block.label} · пин не найден`;
  }
  const shape = block.sockets ? block.sockets() : block;
  const inputs = shape.inputs;
  const outputs = shape.outputs;
  const fields = block.fields;

  return (
    <div
      className={`block${hasError ? " has-error" : ""}`}
      style={{ ...(style || {}), "--block-color": block.color }}
      ref={forwardedRef}
      onClick={onClick}
      id={id ? `block-${id}` : ""}
    >
      <div className="heading">
        <div className="label">{label}</div>
        {onRemove && (
          <button
            type="button"
            className="remove"
            onMouseDown={(event) => {
              event.stopPropagation();
              event.preventDefault();
            }}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
          >
            ×
          </button>
        )}
      </div>
      {fields?.length > 0 && onUpdate && (
        <div
          className="block-content block-fields"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          {fields.map((field) => (
            <BlockField
              key={field.name}
              field={field}
              value={contentProps[field.name] ?? field.defaultValue}
              onChange={(value) => onUpdate({ [field.name]: value })}
            />
          ))}
        </div>
      )}
      <div className="container">
        {inputs && (
          <div className="connections inputs">
            {Object.keys(inputs).map((input) => (
              <Connection
                {...inputs[input]}
                name={input}
                onMouseUp={(event) => onInputMouseUp(event, input)}
              />
            ))}
          </div>
        )}
        {outputs && (
          <div className="connections outputs">
            {Object.keys(outputs).map((output) => (
              <Connection
                {...outputs[output]}
                name={output}
                onMouseDown={(event) => onOutputMouseDown(event, output)}
                isOutput={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
