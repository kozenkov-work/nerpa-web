import Icon from "@/shared/components/ui/Icon";
import { canChangePythonEntry } from "@/core/python/source.js";
import { EntryName } from "./EntryName.jsx";

export function FileEntries({ entries, parent = [], active, onOpen, onCreate, onChange, rename, setRename, onMenu, draft, setDraft }) {
  const newType = draft?.parent === parent.join("/") ? draft.type : null;
  return (
    <ul className="python-editor-file-entries">
      {entries.map((entry) => {
        const path = [...parent, entry.name];
        const fullName = path.join("/");
        const renaming = rename === fullName;
        const nameInput = renaming && (
          <EntryName name={entry.name} label="Новое имя" onCommit={(name) => onChange(path, name)}
            onClose={() => setRename(null)} />
        );
        const events = {
          onContextMenu: (event) => onMenu(event, path, entry),
          onDoubleClick: (event) => {
            if (!canChangePythonEntry(path, entry)) return;
            event.preventDefault();
            setRename(fullName);
          },
        };
        return (
          <li key={entry.name}>
            {entry.type === "directory" ? (
              <details>
                <summary title={fullName} {...events}>
                  <span className="python-editor-folder-closed"><Icon name="folder" size={16} /></span>
                  <span className="python-editor-folder-open"><Icon name="folder-open" size={16} /></span>
                  {renaming ? nameInput : <span className="python-editor-folder-name">{entry.name}</span>}
                </summary>
                <FileEntries entries={entry.children} parent={path} active={active} onOpen={onOpen} onCreate={onCreate}
                  onChange={onChange} rename={rename} setRename={setRename} onMenu={onMenu}
                  draft={draft} setDraft={setDraft} />
              </details>
            ) : renaming ? nameInput : (
              <button type="button" className="python-editor-file" aria-current={fullName === active ? "true" : undefined}
                title={entry.generated ? `${fullName} · сгенерированный файл` : fullName} onClick={() => onOpen(path)} {...events}>
                <Icon name="code" size={16} />
                <span>{entry.name}</span>
              </button>
            )}
          </li>
        );
      })}
      {newType && (
        <li>
          <EntryName key={newType} label={newType === "file" ? "Имя Python-файла" : "Имя папки"}
            placeholder={newType === "file" ? "module.py" : "Имя папки"}
            onCommit={(name) => onCreate(parent, name, newType)}
            onClose={() => setDraft((current) => current === draft ? null : current)} />
        </li>
      )}
    </ul>
  );
}
