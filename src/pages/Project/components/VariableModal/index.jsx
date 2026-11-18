import { useSignal } from "@preact/signals";

import Input from "@/shared/components/ui/Input";
import Modal from "@/shared/components/ui/Modal";
import ToolbarButton from "../ToolbarButton";
import { variableTypes } from "@/core/consts/valueTypes";
import projectsModel from "../../models/ProjectsModel";
import "./style.scss";

function VariableForm({ project, onClose }) {
  const name = useSignal("");
  const type = useSignal("number");
  const duplicate = project.variables.some((item) => item.name === name.value.trim());

  function create(event) {
    event.preventDefault();
    if (projectsModel.createVariable(project.id, name.value, type.value)) onClose();
  }

  return (
    <form className="new-variable" onSubmit={create}>
      <label>
        Название
        <Input
          type="text"
          autoFocus
          required
          value={name.value}
          onInput={(event) => { name.value = event.currentTarget.value; }}
        />
      </label>
      <label>
        Тип
        <select value={type.value} onChange={(event) => { type.value = event.currentTarget.value; }}>
          {Object.entries(variableTypes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {duplicate && <span role="status">Переменная с таким названием уже есть.</span>}
      <div className="actions">
        <button type="button" onClick={onClose}>Отмена</button>
        <button type="submit" disabled={!name.value.trim() || duplicate}>Создать</button>
      </div>
    </form>
  );
}

export default function VariableModal({ project }) {
  const view = useSignal(null);
  const showList = () => { view.value = "list"; };

  return (
    <>
      <ToolbarButton icon="variable" label="Переменные" onClick={showList} />
      {view.value && (
        <Modal title="Переменные" onClose={() => { view.value = null; }}>
          <div className="variable-manager">
            {project.variables.length ? (
              <ul className="variable-list">
                {project.variables.map(({ id, name, type }) => (
                  <li key={id}>
                    <span>{name}</span>
                    <span className="variable-type">{variableTypes[type]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Переменных пока нет.</p>
            )}
            {view.value === "create" ? (
              <VariableForm project={project} onClose={showList} />
            ) : (
              <div className="actions">
                <button type="button" onClick={() => { view.value = "create"; }}>Добавить</button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
