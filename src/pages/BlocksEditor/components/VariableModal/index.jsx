import { useSignal } from "@preact/signals";

import Input from "@/shared/components/ui/Input";
import Icon from "@/shared/components/ui/Icon";
import Modal from "@/shared/components/ui/Modal";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import { variableTypes } from "@/core/consts/valueTypes";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "../../../../models/ProjectsModel.js";
import "./style.scss";

function VariableForm({ project, variable, onClose }) {
  const name = useSignal(variable?.name ?? "");
  const type = useSignal(variable?.type ?? "number");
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

  return (
    <form className="variable-form" onSubmit={save}>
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
      {duplicate && <p role="status">Переменная с таким названием уже есть.</p>}
      {variable && type.value !== variable.type && <p>Несовместимые провода будут отсоединены во всех функциях.</p>}
      <div className="actions">
        <button type="button" onClick={onClose}>Отмена</button>
        <button type="submit" disabled={!title || duplicate || !changed}>{variable ? "Сохранить" : "Создать"}</button>
      </div>
    </form>
  );
}

export default function VariableModal({ project }) {
  const view = useSignal(null);
  const showList = () => { view.value = { mode: "list" }; };
  const { mode, id } = view.value || {};
  const variable = project.variables.find((item) => item.id === id);

  return (
    <>
      <ToolbarButton icon="variable" label="Переменные" onClick={showList} />
      {mode && (
        <Modal title="Переменные" onClose={() => { view.value = null; }}>
          <div className="variable-manager">
            {mode === "create" || (mode === "edit" && variable) ? (
              <VariableForm key={variable?.id ?? "create"} project={project} variable={variable} onClose={showList} />
            ) : mode === "remove" && variable ? (
              <>
                <p>Удалить переменную «{variable.name}»? Её блоки чтения и записи вместе с проводами будут удалены из всех функций.</p>
                <div className="actions">
                  <button type="button" autoFocus onClick={showList}>Отмена</button>
                  <button type="button" onClick={() => {
                    if (functionsModel.removeVariable(variable.id).ok) showList();
                  }}>Удалить</button>
                </div>
              </>
            ) : (
              <>
                {project.variables.length ? (
                  <ul className="variable-list">
                    {project.variables.map(({ id, name, type }) => (
                      <li key={id}>
                        <div className="variable-info">
                          <span>{name}</span>
                          <span className="variable-type">{variableTypes[type]}</span>
                        </div>
                        <div className="variable-actions">
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Изменить переменную «${name}»`}
                            title="Изменить"
                            onClick={() => { view.value = { mode: "edit", id }; }}
                          >
                            <Icon name="pencil" />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Удалить переменную «${name}»`}
                            title="Удалить"
                            onClick={() => { view.value = { mode: "remove", id }; }}
                          >
                            <Icon name="trash" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty">Переменных пока нет.</p>
                )}
                <div className="actions">
                  <button type="button" onClick={() => { view.value = { mode: "create" }; }}>Добавить</button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
