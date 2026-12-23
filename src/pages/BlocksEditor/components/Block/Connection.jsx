import { variableTypes } from "@/core/consts/valueTypes";
import { connectionsColors } from "@/core/data/colors";

export default function Connection({
  type,
  allowed,
  conflict,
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
      title={conflict ? "Конфликт типов" : (allowed ?? [type]).map((t) => variableTypes[t] ?? t).join(", ")}
      ref={forwardedRef || (() => { })}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      id={`connection-${name}`}
    >
      {!isOutput && (
        <div
          className="circle"
          style={{ backgroundColor: connectionsColors[conflict ? "conflict" : type] }}
        ></div>
      )}
      <div className="label">{label}</div>
      {isOutput && (
        <div
          className="circle"
          style={{ backgroundColor: connectionsColors[conflict ? "conflict" : type] }}
        ></div>
      )}
    </div>
  );
}
