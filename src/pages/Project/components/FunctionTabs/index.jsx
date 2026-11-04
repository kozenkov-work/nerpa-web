import { useSignal } from "@preact/signals";

import Modal from "@/shared/components/ui/Modal";
import { connectionsColors } from "@/core/data/colors";
import functionsModel from "../../models/FunctionsModel";
import "./style.scss";

const socketTypes = [
  ["number", "Число"],
  ["string", "Строка"],
  ["boolean", "Логическое"],
  ["flow", "Поток"],
];

function socketsObject(list) {
  return Object.fromEntries(list.map((item) => [item.id, { label: item.label, type: item.type }]));
}

export default function FunctionTabs() {
  const open = useSignal(false);
  const name = useSignal("");
  const inputs = useSignal([]);
  const outputs = useSignal([]);
  const editing = useSignal(null);
  const picking = useSignal(null);

  function openCreate() {
    name.value = `Функция ${functionsModel.functions.value.length + 1}`;
    inputs.value = [];
    outputs.value = [];
    editing.value = null;
    picking.value = null;
    open.value = true;
  }

  function create() {
    const nextName = name.value.trim();
    if (!nextName) return;
    functionsModel.create(nextName, socketsObject(inputs.value), socketsObject(outputs.value));
    open.value = false;
  }

  function addSocket(side) {
    const list = side === "inputs" ? inputs : outputs;
    list.value = [
      ...list.value,
      {
        id: crypto.randomUUID(),
        label: side === "inputs" ? `Вход ${list.value.length + 1}` : `Выход ${list.value.length + 1}`,
        type: "number",
      },
    ];
  }

  function updateSocket(side, id, patch) {
    const list = side === "inputs" ? inputs : outputs;
    list.value = list.value.map((item) => (item.id === id ? { ...item, ...patch } : item));
  }

  return (
    <div className="function-tabs">
      {functionsModel.functions.value.map((fn) => (
        <button
          key={fn.id}
          type="button"
          className={fn.id === functionsModel.activeId.value ? "tab active" : "tab"}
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
              {[["inputs", "Входы", inputs.value], ["outputs", "Выходы", outputs.value]].map(([side, title, list]) => (
                <div key={side} className={`column ${side}`}>
                  <div className="title">{title}</div>
                  <div className="list">
                    {list.map((item) => (
                      <div key={item.id} className="socket">
                        {side === "inputs" && (
                          <button
                            type="button"
                            className="circle"
                            style={{ backgroundColor: connectionsColors[item.type] }}
                            onClick={() => {
                              picking.value = picking.value === item.id ? null : item.id;
                            }}
                          />
                        )}
                        {editing.value === item.id ? (
                          <input
                            defaultValue={item.label}
                            ref={(element) => {
                              if (!element) return;
                              requestAnimationFrame(() => {
                                element.focus();
                                element.select();
                              });
                            }}
                            onBlur={(event) => {
                              const next = event.currentTarget.value.trim();
                              updateSocket(side, item.id, { label: next || item.label });
                              editing.value = null;
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                event.currentTarget.blur();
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
                        {side === "outputs" && (
                          <button
                            type="button"
                            className="circle"
                            style={{ backgroundColor: connectionsColors[item.type] }}
                            onClick={() => {
                              picking.value = picking.value === item.id ? null : item.id;
                            }}
                          />
                        )}
                        {picking.value === item.id && (
                          <div className="types">
                            {socketTypes.map(([type, label]) => (
                              <button
                                key={type}
                                type="button"
                                onClick={() => {
                                  updateSocket(side, item.id, { type });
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
                    ))}
                  </div>
                  <button type="button" className="add-socket" onClick={() => addSocket(side)}>
                    +
                  </button>
                </div>
              ))}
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
