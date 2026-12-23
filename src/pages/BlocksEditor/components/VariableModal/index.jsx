import { useSignal } from "@preact/signals";

import Icon from "@/shared/components/ui/Icon";
import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import { variableTypes } from "@/core/consts/valueTypes";
import functionsModel from "../../models/FunctionsModel";
import { VariableForm } from "./VariableForm.jsx";
import "./style.scss";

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
            {mode === "create" ? (
              <VariableForm project={project} onClose={showList} />
            ) : mode === "remove" && variable ? (
              <>
                <p>Удалить переменную «{variable.name}»? Её блоки чтения и записи вместе с проводами будут удалены из всех функций.</p>
                <ModalActions>
                  <button type="button" autoFocus onClick={showList}>Отмена</button>
                  <button type="button" onClick={() => {
                    if (functionsModel.removeVariable(variable.id).ok) showList();
                  }}>Удалить</button>
                </ModalActions>
              </>
            ) : (
              <>
                {project.variables.length ? (
                  <ul className="variable-list">
                    {project.variables.map((item) => {
                      const { id: itemId, name, type } = item;
                      const editing = mode === "edit" && id === itemId;
                      return (
                        <li key={itemId} className={editing ? "variable-editing" : undefined}>
                          {editing ? <VariableForm project={project} variable={item} onClose={showList} /> : (
                            <>
                              <button type="button" className="variable-info" aria-label={`Изменить переменную «${name}»`}
                                onClick={() => { view.value = { mode: "edit", id: itemId }; }}>
                                <span>{name}</span>{" "}
                                <span className="variable-type">{variableTypes[type]}</span>
                              </button>
                              <button type="button" className="icon-button"
                                aria-label={`Удалить переменную «${name}»`} title="Удалить"
                                onClick={() => { view.value = { mode: "remove", id: itemId }; }}>
                                <Icon name="trash" />
                              </button>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="empty">Переменных пока нет.</p>
                )}
                <ModalActions>
                  <button type="button" data-primary onClick={() => { view.value = { mode: "create" }; }}>Добавить</button>
                </ModalActions>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
