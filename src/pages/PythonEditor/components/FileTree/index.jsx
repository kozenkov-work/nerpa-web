import { useState } from "preact/hooks";
import { notify } from "@/shared/components/ui/Notification";
import { contextPosition } from "../ContextMenu.jsx";
import { EntryMenu } from "./EntryMenu.jsx";
import { FileEntries } from "./FileEntries.jsx";

export function FileTree({ entries, active, onOpen, onCreate, onChange, readSource }) {
  const [rename, setRename] = useState(null);
  const [menu, setMenu] = useState(null);
  const [draft, setDraft] = useState(null);

  function openMenu(event, path, entry) {
    const position = contextPosition(event, !entry);
    const directory = entry?.type === "directory" ? position.trigger.parentElement : null;
    setMenu({ ...position, path, entry, directory });
  }

  async function copyEntry(kind) {
    const { entry, path } = menu;
    setMenu(null);
    const text = kind === "name" ? entry.name : readSource(path) ?? entry.source;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      notify({ title: "Не удалось записать в буфер обмена", tone: "error" });
    }
  }

  return (
    <aside className="python-editor-files" aria-label="Файлы проекта" tabIndex={0}
      onContextMenu={(event) => openMenu(event, [], null)}>
      <h2>Файлы</h2>
      <FileEntries entries={entries} active={active} onOpen={onOpen} onCreate={onCreate} onChange={onChange}
        rename={rename} setRename={setRename} onMenu={openMenu} draft={draft} setDraft={setDraft} />
      {menu && (
        <EntryMenu menu={menu} onClose={() => setMenu(null)} onCopy={copyEntry} onToggle={() => {
          menu.directory.open = !menu.directory.open;
          setMenu(null);
        }} onCreate={(type) => {
          if (menu.directory) menu.directory.open = true;
          setDraft({ parent: menu.path.join("/"), type });
          setMenu(null);
        }} onRename={() => {
          setRename(menu.path.join("/"));
          setMenu(null);
        }} onDelete={() => {
          setMenu(null);
          if (!window.confirm(`Удалить «${menu.entry.name}»?`)) return;
          const result = onChange(menu.path);
          if (result.error) notify({ title: result.error, tone: "error" });
        }} />
      )}
    </aside>
  );
}
