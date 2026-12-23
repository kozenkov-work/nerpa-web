import { useSignal } from "@preact/signals";
import Icon from "@/shared/components/ui/Icon";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "@/models/ProjectsModel.js";
import { hasActiveError } from "../../models/ErrorsModel";
import { NewFunctionModal } from "./NewFunctionModal.jsx";
import "./style.scss";

export default function FunctionTabs() {
  const dialog = useSignal(null);

  return (
    <div className="function-tabs">
      {functionsModel.functions.value.map((fn) => (
        <div
          key={fn.id}
          className={["tab", fn.id === functionsModel.activeId.value && "active",
            hasActiveError(projectsModel.currentId.value, fn.id) && "has-error"].filter(Boolean).join(" ")}
        >
          <button type="button" className="tab-name" onClick={() => functionsModel.select(fn.id)}>
            {fn.name}
          </button>
          {!fn.fixed && (
            <button type="button" className="tab-settings" title="Настройки функции"
              aria-label={`Изменить функцию «${fn.name}»`} onClick={() => { dialog.value = { fn }; }}>
              <Icon name="settings" size={16} />
            </button>
          )}
        </div>
      ))}
      <button type="button" className="tab add" onClick={() => { dialog.value = {}; }}>
        +
      </button>
      {dialog.value && <NewFunctionModal fn={dialog.value.fn} onClose={() => { dialog.value = null; }} />}
    </div>
  );
}
