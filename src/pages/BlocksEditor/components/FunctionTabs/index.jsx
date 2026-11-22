import { useSignal } from "@preact/signals";
import { useLayoutEffect, useRef } from "preact/hooks";

import Modal from "@/shared/components/ui/Modal";
import { connectionsColors } from "@/core/data/colors";
import { defaultResult } from "@/core/data/blocks/signature";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "../../../../models/ProjectsModel.js";
import { hasActiveError } from "../../models/ErrorsModel";
import "./style.scss";

const socketTypes = [
  ["number", "Число"],
  ["string", "Строка"],
  ["boolean", "Логическое"],
];

function socketsObject(list) {
  return Object.fromEntries(list.map((item) => [item.id, { label: item.label, type: item.type }]));
}

function SocketField({ item, isOutput = false, editing, picking, update }) {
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
      style={{ backgroundColor: connectionsColors[item.type] }}
      onClick={() => {
        picking.value = picking.value === item.id ? null : item.id;
      }}
    />
  );

  return (
    <div className="socket">
      {!isOutput && typeButton}
      {isEditing ? (
        <input
          ref={field}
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

export default function FunctionTabs() {
  const open = useSignal(false);
  const name = useSignal("");
  const inputs = useSignal([]);
  const result = useSignal(defaultResult);
  const withFlow = useSignal(false);
  const withResult = useSignal(true);
  const editing = useSignal(null);
  const picking = useSignal(null);

  function openCreate() {
    name.value = `Функция ${functionsModel.functions.value.length + 1}`;
    inputs.value = [];
    result.value = defaultResult;
    withFlow.value = false;
    withResult.value = true;
    editing.value = null;
    picking.value = null;
    open.value = true;
  }

  function create() {
    const nextName = name.value.trim();
    if (!nextName) return;
    functionsModel.create(nextName, socketsObject(inputs.value), withResult.value ? result.value : null, "user", withFlow.value);
    open.value = false;
  }

  function addSocket() {
    inputs.value = [
      ...inputs.value,
      {
        id: `input-${crypto.randomUUID()}`,
        label: `Вход ${inputs.value.length + 1}`,
        type: "number",
      },
    ];
  }

  function updateInput(id, patch) {
    inputs.value = inputs.value.map((item) => (item.id === id ? { ...item, ...patch } : item));
  }

  return (
    <div className="function-tabs">
      {functionsModel.functions.value.map((fn) => (
        <button
          key={fn.id}
          type="button"
          className={["tab", fn.id === functionsModel.activeId.value && "active",
            hasActiveError(projectsModel.currentId.value, fn.id) && "has-error"].filter(Boolean).join(" ")}
          onClick={() => functionsModel.select(fn.id)}
        >
          {fn.name}
        </button>
      ))}
      <button type="button" className="tab add" onClick={openCreate}>
        +
      </button>
      {open.value && (
        <Modal title="Новая функция" onClose={() => { open.value = false; }}>
          <form
            className="new-function"
            onSubmit={(event) => {
              event.preventDefault();
              create();
            }}
          >
            <label className="name">
              Имя
              <input
                value={name.value}
                autoFocus
                onInput={(event) => {
                  name.value = event.currentTarget.value;
                }}
              />
            </label>
            <div
              className="sockets"
              onMouseDown={(event) => {
                if (!event.target.closest(".circle") && !event.target.closest(".types")) {
                  picking.value = null;
                }
              }}
            >
              <div className="column inputs">
                <div className="title">Входы</div>
                <div className="list">
                  {inputs.value.map((item) => (
                    <SocketField
                      key={item.id}
                      item={item}
                      editing={editing}
                      picking={picking}
                      update={(patch) => updateInput(item.id, patch)}
                    />
                  ))}
                </div>
                <button type="button" className="add-socket" onClick={addSocket}>
                  +
                </button>
              </div>
              <div className="column outputs">
                <div className="title">Выходы</div>
                <div className="list">
                  {withResult.value && <SocketField
                    item={{ id: "result", ...result.value }}
                    isOutput
                    editing={editing}
                    picking={picking}
                    update={(patch) => { result.value = { ...result.value, ...patch }; }}
                  />}
                </div>
                {withFlow.value && (
                  <button type="button" className="signature-action" onClick={() => {
                    withResult.value = !withResult.value;
                    editing.value = null;
                    picking.value = null;
                  }}>
                    {withResult.value ? "Убрать результат" : "Добавить результат"}
                  </button>
                )}
              </div>
            </div>
            <div className={`flow-row${withFlow.value ? " enabled" : ""}`} style={{ "--flow-color": connectionsColors.flow }}>
              <span className="flow-port"><span className="flow-dot" aria-hidden="true" />Пред</span>
              <button type="button" className="signature-action" onClick={() => {
                withFlow.value = !withFlow.value;
                if (!withFlow.value) withResult.value = true;
              }}>
                {withFlow.value ? "Убрать поток" : "Добавить поток"}
              </button>
              <span className="flow-port">След<span className="flow-dot" aria-hidden="true" /></span>
            </div>
            <button className="submit" type="submit" disabled={!name.value.trim()}>
              Создать
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
