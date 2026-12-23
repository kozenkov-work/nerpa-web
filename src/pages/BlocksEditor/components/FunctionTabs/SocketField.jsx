import Icon from "@/shared/components/ui/Icon";
import { useLayoutEffect, useRef } from "preact/hooks";
import { TextInput } from "@/shared/components/ui/Input";
import { connectionsColors } from "@/core/data/colors";

import { variableTypes } from "@/core/consts/valueTypes";

const socketTypes = Object.entries(variableTypes);

export function SocketField({ item, isOutput = false, editing, picking, update, remove }) {
  const field = useRef(null);
  const isEditing = editing.value === item.id;
  useLayoutEffect(() => {
    if (!isEditing) return;
    field.current.focus();
    field.current.select();
  }, [isEditing]);

  function finishEdit(value) {
    const label = value.trim();
    if (label && label !== item.label) update({ label });
    editing.value = null;
  }

  const typeButton = (
    <button
      type="button"
      className="circle"
      aria-label={`Тип: ${item.label}`}
      aria-expanded={picking.value === item.id}
      style={{ backgroundColor: connectionsColors[item.type] ?? connectionsColors.conflict }}
      onClick={() => {
        picking.value = picking.value === item.id ? null : item.id;
      }}
    />
  );

  return (
    <div className="socket">
      {!isOutput && typeButton}
      {isEditing ? (
        <TextInput
          ref={field}
          aria-label="Имя порта"
          defaultValue={item.label}
          onBlur={(event) => finishEdit(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              finishEdit(event.currentTarget.value);
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="socket-name"
          onClick={() => {
            editing.value = item.id;
            picking.value = null;
          }}
        >
          {item.label}
        </button>
      )}
      {isOutput && typeButton}
      {remove && (
        <button type="button" className="remove-input" title="Удалить вход"
          aria-label={`Удалить вход «${item.label}»`} onClick={remove}>
          <Icon name="trash" size={14} />
        </button>
      )}
      {picking.value === item.id && (
        <div className="types">
          {socketTypes.map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                update({ type });
                picking.value = null;
              }}
            >
              <span className="dot" style={{ backgroundColor: connectionsColors[type] }} />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
