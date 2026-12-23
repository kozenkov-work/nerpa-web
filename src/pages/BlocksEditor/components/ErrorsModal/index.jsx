import { useSignal } from "@preact/signals";
import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import functionsModel from "../../models/FunctionsModel";
import ErrorLocation from "../ErrorLocation";
import { clearErrors, getErrors, removeError } from "../../models/ErrorsModel";
import "./style.scss";

const stages = { build: "Сборка", editor: "Редактор" };

export default function ErrorsModal({ projectId }) {
  const open = useSignal(false);
  const errors = getErrors(projectId);

  function select(functionId) {
    if (!functionsModel.functions.value.some(({ id }) => id === functionId)) return;
    functionsModel.select(functionId, "diagnostic");
    open.value = false;
  }

  return (
    <>
      <ToolbarButton
        icon="alert-circle"
        label={errors.length ? `Журнал ошибок (${errors.length})` : "Журнал ошибок"}
        onClick={() => { open.value = true; }}
      >
        {errors.length > 0 && <span aria-hidden="true">{errors.length}</span>}
      </ToolbarButton>
      {open.value && (
        <Modal title="Журнал ошибок" onClose={() => { open.value = false; }}>
          {errors.length ? (
            <ol className="error-log">
              {errors.map((error) => (
                <li key={error.id}>
                  <div className="error-entry">
                    <p className="error-message">{error.error.message}</p>
                    <ErrorLocation location={error.location} onSelectFunction={select} />
                    <div className="error-details">
                      <span>{stages[error.stage] || error.stage}</span>
                      <time dateTime={error.time.toISOString()}>{error.time.toLocaleTimeString()}</time>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="remove-error"
                    aria-label={`Удалить запись: ${error.error.message}`}
                    onClick={() => removeError(projectId, error.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ol>
          ) : <p className="error-log-empty">Ошибок пока нет.</p>}
          <ModalActions className="error-log-actions">
            <button type="button" disabled={!errors.length} onClick={() => clearErrors(projectId)}>
              Очистить журнал
            </button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
