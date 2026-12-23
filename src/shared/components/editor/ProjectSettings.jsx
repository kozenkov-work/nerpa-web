import { useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { PYTHON_CODE } from "@/core/consts/projectTypes.js";
import projectsModel from "@/models/ProjectsModel.js";
import { clearProjectUndo } from "@/pages/BlocksEditor/undo.js";
import { clearErrors } from "@/pages/BlocksEditor/models/ErrorsModel.js";
import { rememberProjectFolder } from "@/pages/PythonEditor/disk/store.js";
import Icon from "@/shared/components/ui/Icon";
import { TextInput } from "@/shared/components/ui/Input";
import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import Divider from "@/shared/components/ui/Divider";
import { notify } from "@/shared/components/ui/Notification";
import ToolbarButton from "./ToolbarButton.jsx";
import "./projectSettings.scss";

export function ProjectSettings({ project, card = false, busy = false, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {card ? (
        <button type="button" className="card-settings" title="Настройки проекта"
          aria-label={`Настройки проекта «${project.name}»`} onClick={() => setOpen(true)}>
          <Icon name="settings" size={18} />
        </button>
      ) : (
        <ToolbarButton icon="settings" label="Настройки проекта" onClick={() => setOpen(true)} />
      )}
      {open && (
        <SettingsDialog project={project} card={card} busy={busy} close={() => setOpen(false)}>
          {children}
        </SettingsDialog>
      )}
    </>
  );
}

function SettingsDialog({ project, card, busy, close, children }) {
  const { route } = useLocation();
  const [name, setName] = useState(project.name);
  const [confirming, setConfirming] = useState(false);
  const title = name.trim();
  const duplicate = projectsModel.projects.value.some((item) => item.id !== project.id && item.name === title);
  const python = project.type === PYTHON_CODE;

  function rename(event) {
    event.preventDefault();
    if (title && !duplicate && projectsModel.renameProject(project.id, title)) close();
  }

  function remove() {
    if (busy || !projectsModel.removeProject(project.id)) return;
    if (python) {
      rememberProjectFolder(project.id, null).catch(() => {
        notify({ title: "Проект удалён, но не удалось очистить привязку папки.", tone: "error" });
      });
    } else {
      clearProjectUndo(project.id);
      clearErrors(project.id);
    }
    close();
    if (!card) route("/", true);
  }

  if (confirming) {
    const cancel = () => setConfirming(false);
    return (
      <Modal title="Удалить проект?" onClose={cancel}>
        <div className="project-settings">
          <p>Проект «{project.name}» будет удалён из браузера. Отменить удаление нельзя.</p>
          {python && <p>Файлы в папке на диске останутся без изменений.</p>}
          <ModalActions>
            <button type="button" autoFocus onClick={cancel}>Отмена</button>
            <button type="button" className="danger" disabled={busy} onClick={remove}>Удалить</button>
          </ModalActions>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Настройки проекта" onClose={close}>
      <form className="project-settings" onSubmit={rename}>
        <TextInput label="Название проекта" value={name} onInput={(event) => setName(event.currentTarget.value)}
          message={duplicate ? "Проект с таким названием уже есть." : ""}
          status={duplicate ? "error" : undefined} autoFocus required />
        {children && <><Divider />{children}</>}
        <Divider />
        <ModalActions>
          <button type="button" className="danger remove-project" disabled={busy}
            onClick={() => setConfirming(true)}>Удалить проект</button>
          <button type="submit" disabled={!title || duplicate || title === project.name}>Сохранить</button>
        </ModalActions>
      </form>
    </Modal>
  );
}
