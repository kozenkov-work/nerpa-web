import { SocketField } from "./SocketField.jsx";

export function FunctionPorts({ inputs, result, withResult, withFlow, editing, picking, addSocket, updateInput }) {
  return (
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
              remove={() => { inputs.value = inputs.value.filter((input) => input.id !== item.id); }}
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
  );
}
