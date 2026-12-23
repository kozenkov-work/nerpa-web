import { ContextMenu } from "../ContextMenu.jsx";
import { canChangePythonEntry } from "@/core/python/source.js";
import Icon from "@/shared/components/ui/Icon";

export function EntryMenu({ menu, onClose, onRename, onDelete, onCreate, onCopy, onToggle }) {
  const { entry, directory } = menu;
  const allowed = entry && canChangePythonEntry(menu.path, entry);

  return (
    <ContextMenu menu={menu} onClose={onClose}
      label={entry ? `Действия для ${entry.name}` : "Действия в корне проекта"}>
      {directory && (
        <div className="python-editor-entry-menu-group">
          <button type="button" onClick={onToggle}>
            <Icon name={directory.open ? "folder" : "folder-open"} size={15} />
            {directory.open ? "Свернуть" : "Раскрыть"}
          </button>
        </div>
      )}
      {entry && (
        <div className="python-editor-entry-menu-group">
          <button type="button" disabled={!allowed} onClick={onRename}>
            <Icon name="pencil" size={15} /> Переименовать
          </button>
          <button type="button" disabled={!allowed} onClick={onDelete}>
            <Icon name="trash" size={15} /> Удалить
          </button>
        </div>
      )}
      {entry && (
        <div className="python-editor-entry-menu-group" role="group" aria-label="Скопировать">
          <div className="python-editor-entry-menu-label" aria-hidden="true">Скопировать</div>
          {entry.type === "file" && (
            <button type="button" onClick={() => onCopy("source")}><Icon name="code" size={15} /> Содержимое</button>
          )}
          <button type="button" onClick={() => onCopy("name")}><Icon name="copy" size={15} /> Имя</button>
        </div>
      )}
      {(!entry || directory) && (
        <div className="python-editor-entry-menu-group" role="group" aria-label="Создать">
          <div className="python-editor-entry-menu-label" aria-hidden="true">Создать</div>
          <button type="button" onClick={() => onCreate("file")}>
            <Icon name="file-plus" size={15} /> Модуль
          </button>
          <button type="button" onClick={() => onCreate("directory")}>
            <Icon name="folder-plus" size={15} /> Папку
          </button>
        </div>
      )}
    </ContextMenu>
  );
}
