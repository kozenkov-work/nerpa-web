import { useRef } from "preact/hooks";
import { pythonFilename } from "@/core/python/source.js";
import { CodeDocument } from "./components/CodeEditor/index.jsx";
import { EditorToolbar } from "./components/EditorToolbar.jsx";
import { FileTree } from "./components/FileTree/index.jsx";
import { useBuildProgram } from "./hooks/useBuildProgram.js";
import { useProjectFiles } from "./hooks/useProjectFiles.js";
import "./style.scss";

export function PythonEditor({ project }) {
  const files = useProjectFiles(project);
  const sourceField = useRef(null);
  const { activeFile, source, generated, latestFile, openFile, createEntry, changeEntry, readSource } = files;
  const build = useBuildProgram(project, activeFile, latestFile, openFile, sourceField);

  return (
    <div className="python-editor">
      <EditorToolbar project={project} files={files} build={build} sourceField={sourceField} />
      <div className="python-editor-workspace">
        <FileTree entries={project.files} active={activeFile} onOpen={openFile} onCreate={createEntry}
          onChange={changeEntry} readSource={readSource} />
        <CodeDocument key={activeFile} filename={activeFile} source={source} sourceField={sourceField}
          readOnly={generated} errorLine={activeFile === pythonFilename ? build.errorLine : null}
          onEdit={(source) => { build.clearBuildError(); files.updateSource(source); }}
          onSave={files.saveSource} onRequestSave={files.requestSave} />
      </div>
    </div>
  );
}
