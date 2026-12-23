import { ProjectSettings as SharedSettings } from "@/shared/components/editor/ProjectSettings.jsx";
import { TextInput } from "@/shared/components/ui/Input";
import Icon from "@/shared/components/ui/Icon";
import { useFolderSync } from "../disk/useFolderSync.js";

export function ProjectSettings({ project, saveRequest, snapshot, applyFiles }) {
  const { folder, status, busy, chooseFolder, grantAccess, disconnect } = useFolderSync({
    id: project.id, files: project.files, saveRequest, snapshot, applyFiles,
  });

  const supported = typeof window.showDirectoryPicker === "function";
  const folderStatus = status?.text ?? (folder ? "Папка подключена" : supported
    ? "Папка не подключена" : "Браузер не поддерживает выбор папки");
  const chooseLabel = folder ? "Сменить папку" : "Выбрать папку";

  return (
    <SharedSettings project={project} busy={busy}>
      <section aria-label="Папка на диске">
        <TextInput label="Папка на диске" value={folder?.name ?? ""} placeholder="Выберите папку"
          title={folder?.name} message={folderStatus}
          status={status?.kind === "permission" ? "warning" : status?.kind} readOnly actions={(
            <>
              <button type="button" aria-label={chooseLabel} title={chooseLabel}
                disabled={!supported || busy} onClick={chooseFolder}>
                <Icon name={folder ? "refresh" : "folder-plus"} size={16} />
              </button>
              {folder && (
                <button type="button" aria-label="Отключить папку" title="Отключить папку"
                  disabled={busy} onClick={disconnect}>
                  <Icon name="unlink" size={16} />
                </button>
              )}
              {folder && status?.kind === "permission" && (
                <button type="button" aria-label="Разрешить доступ" title="Разрешить доступ"
                  disabled={busy} onClick={grantAccess}>
                  <Icon name="alert-circle" size={16} />
                </button>
              )}
            </>
          )} />
      </section>
    </SharedSettings>
  );
}
