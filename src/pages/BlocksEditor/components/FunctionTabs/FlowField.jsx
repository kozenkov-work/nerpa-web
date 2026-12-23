import { connectionsColors } from "@/core/data/colors";

export function FlowField({ withFlow, withResult }) {
  return (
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
  );
}
