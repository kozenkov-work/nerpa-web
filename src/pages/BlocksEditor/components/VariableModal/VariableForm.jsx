import { useSignal } from "@preact/signals";
import Icon from "@/shared/components/ui/Icon";
import { TextInput } from "@/shared/components/ui/Input";
import { ModalActions } from "@/shared/components/ui/Modal";
import Select from "@/shared/components/ui/Select";
import { variableTypes } from "@/core/consts/valueTypes";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "@/models/ProjectsModel.js";

const typeOptions = Object.entries(variableTypes).map(([value, label]) => ({ value, label }));

export function VariableForm({ project, variable, onClose }) {
  const name = useSignal(variable?.name ?? "");
  const type = useSignal(variable?.type ?? "int");
  const title = name.value.trim();
  const duplicate = project.variables.some((item) => item.id !== variable?.id && item.name === title);
  const changed = !variable || title !== variable.name || type.value !== variable.type;

  function save(event) {
    event.preventDefault();
    const saved = variable
      ? functionsModel.updateVariable(variable.id, title, type.value).ok
      : projectsModel.createVariable(project.id, title, type.value);
    if (saved) onClose();
  }

  const typeSelect = (
    <Select aria-label="Тип переменной" value={type.value} options={typeOptions}
      onChange={(value) => { type.value = value; }} />
  );

  return (
    <form className={variable ? "variable-form variable-form-inline" : "variable-form"} onSubmit={save}
      onKeyDown={(event) => {
        if (variable && event.key === "Escape" && !event.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}>
      <TextInput
        label={variable ? undefined : "Название"}
        aria-label={variable ? "Название переменной" : undefined}
        autoFocus
        required
        value={name.value}
        message={duplicate ? "Переменная с таким названием уже есть." : ""}
        status={duplicate ? "error" : undefined}
        onInput={(event) => { name.value = event.currentTarget.value; }}
      />
      {variable ? typeSelect : <label>Тип{typeSelect}</label>}
      {variable ? (
        <div className="variable-actions">
          <button type="submit" className="icon-button" aria-label="Сохранить изменения" title="Сохранить"
            disabled={!title || duplicate || !changed}>
            <Icon name="check" size={16} />
          </button>
          <button type="button" className="icon-button" aria-label="Отменить редактирование" title="Отмена"
            onClick={onClose}>
            <Icon name="arrow-back-up" size={16} />
          </button>
        </div>
      ) : (
        <ModalActions>
          <button type="button" onClick={onClose}>Отмена</button>
          <button type="submit" disabled={!title || duplicate}>Создать</button>
        </ModalActions>
      )}
      {variable && type.value !== variable.type && <p>Несовместимые провода будут отсоединены во всех функциях.</p>}
    </form>
  );
}
