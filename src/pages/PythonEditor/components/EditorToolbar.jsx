import Icon from "@/shared/components/ui/Icon";
import { downloadFile, projectFilename } from "@/shared/downloadFile";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import ProgramModal from "@/shared/components/editor/ProgramModal/index.jsx";
import { ProjectSettings } from "./ProjectSettings.jsx";

export function EditorToolbar({ project, files, build, sourceField }) {
  const { activeFile, path, latestFile, saveRequest, projectSnapshot, applyDiskFiles } = files;
  const { buildProgram, showBuildError } = build;
  const activeName = path.at(-1);

  function exportSource() {
    const file = latestFile.current;
    const name = file.path.at(-1);
    const mime = name.endsWith(".py") ? "text/x-python" : "text/plain";
    downloadFile(new Blob([file.source], { type: `${mime};charset=utf-8` }), name);
  }

  function exportProject() {
    const files = projectSnapshot();
    const file = new Blob([JSON.stringify({ ...project, files }, null, 2)], { type: "application/json" });
    downloadFile(file, projectFilename(project.name, "json"));
  }

  return (
    <div className="toolbar" role="group" aria-label="Действия с файлом">
      <a href="/" aria-label="Главная" title="Главная">
        <Icon name="home" />
      </a>
      <ProgramModal projectName={project.name} build={buildProgram} onBuildError={showBuildError}
        shortcutTarget={sourceField} />
      <ProjectSettings project={project} saveRequest={saveRequest} snapshot={projectSnapshot} applyFiles={applyDiskFiles} />
      <ToolbarButton icon="download" label={`Скачать ${activeName}`} onClick={exportSource}>
        {activeName.endsWith(".py") ? ".py" : "Файл"}
      </ToolbarButton>
      <ToolbarButton icon="download" label="Экспортировать проект" onClick={exportProject}>.json</ToolbarButton>
      <a href="/docs/projects/python/index.html" target="_blank" rel="noopener"
        aria-label="Справка Python (новая вкладка)" title="Справка Python">
        <Icon name="book" />
      </a>
      <span className="python-editor-filename" title={activeFile}>{activeFile}</span>
    </div>
  );
}
