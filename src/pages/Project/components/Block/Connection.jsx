import { connectionsColors } from "@/core/data/colors";

export default function Connection({
  type,
  name,
  label,
  isOutput,
  forwardedRef,
  onMouseDown = () => { },
  onMouseUp = () => { },
}) {
  return (
    <div
      className="connection"
      ref={forwardedRef || (() => { })}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      id={`connection-${name}`}
    >
      {!isOutput && (
        <div
          className="circle"
          style={{ backgroundColor: connectionsColors[type] }}
        ></div>
      )}
      <div className="label">{label}</div>
      {isOutput && (
        <div
          className="circle"
          style={{ backgroundColor: connectionsColors[type] }}
        ></div>
      )}
    </div>
  );
}
