import { blocks } from "@/core/data/blocks/index";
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
  onOutputMouseDown = () => { },
  onInputMouseUp = () => { },
  id = "",
  value,
  pin,
}) {
  const block = blocks[type];
  const inputs = block.inputs;
  const outputs = block.outputs;
  const Content = block.content;

  return (
    <div
      className="block"
      style={{ ...(style || {}), "--block-color": block.color }}
      ref={forwardedRef}
      onClick={onClick}
      id={id ? `block-${id}` : ""}
    >
      <div className="heading">
        <div className="label">{block.label}</div>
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
      {Content && onUpdate && (
        <div
          className="block-content"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <Content id={id} value={value} pin={pin} update={onUpdate} />
        </div>
      )}
      <div className="container">
        {inputs && (
          <div className="connections inputs">
            {Object.keys(inputs).map((input) => (
              <Connection
                {...inputs[input]}
                blockType={type}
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
                blockType={type}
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
