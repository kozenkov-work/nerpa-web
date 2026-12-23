import { getBlockDefinition } from "@/core/data/blocks/index";
import { namedPinReference } from "@/core/data/blocks/pinCategory";
import { BlockField } from "./BlockField.jsx";
import { useLessonTarget } from "@/shared/components/editor/LessonCoach/index.jsx";
import { BlockHeading } from "./BlockHeading.jsx";
import functionsModel from "../../models/FunctionsModel";
import Connection from "./Connection";
import "./style.scss";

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
  const shape = block.sockets ? block.sockets(undefined, contentProps) : block;
  const inputs = shape.inputs;
  const outputs = shape.outputs;
  const fields = block.fields;
  const target = useLessonTarget();

  return (
    <div
      className={`block${hasError ? " has-error" : ""}`}
      style={{ ...(style || {}), "--block-color": block.color }}
      ref={forwardedRef}
      onClick={onClick}
      id={id ? `block-${id}` : ""}
      {...target(id ? `block:${id}` : `palette:${type}`)}
    >
      <BlockHeading label={label} onRemove={onRemove} />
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
              target={target(`block:${id}:${field.name}`)}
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
                {...contentProps.inputs?.[input]}
                allowed={contentProps.inputs?.[input]?.allowed ?? block.generics?.[inputs[input].type]}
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
                {...contentProps.outputs?.[output]}
                allowed={contentProps.outputs?.[output]?.allowed ?? block.generics?.[outputs[output].type]}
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
