import { useEffect, useRef, useState } from "preact/hooks";
import { useRoute } from "preact-iso";

import Playground from "./components/Playground";
import NewBlockPanel from "./components/NewBlockPanel";
import FunctionTabs from "./components/FunctionTabs";
import ProgramModal from "@/shared/components/editor/ProgramModal/index.jsx";
import { LessonCoach, LessonTarget } from "@/shared/components/editor/LessonCoach/index.jsx";
import VariableModal from "./components/VariableModal";
import projectsModel from "../../models/ProjectsModel.js";
import functionsModel from "./models/FunctionsModel";
import ErrorsModal from "./components/ErrorsModal";
import Icon from "@/shared/components/ui/Icon";
import { downloadFile, projectFilename } from "@/shared/downloadFile";
import PlaygroundToolbar from "./components/Playground/Toolbar";
import ToolbarButton from "@/shared/components/editor/ToolbarButton.jsx";
import { ProjectSettings } from "@/shared/components/editor/ProjectSettings.jsx";
import blocksModel from "./models/BlocksModel";
import { view } from "./components/Playground/view";
import { canUndo, loadUndo, undo } from "./undo";

import { useEditorErrors } from "./hooks/useEditorErrors.jsx";
import "./style.scss";

export function BlocksEditor({ session }) {
  const { params } = useRoute();
  const [loadedId, setLoadedId] = useState(null);
  const playgroundRef = useRef(null);
  const workspaceRef = useRef(null);

  function addBlock(type) {
    const playground = playgroundRef.current.getBoundingClientRect();
    const workspace = workspaceRef.current.getBoundingClientRect();
    const { x, y, scale } = view.value;

    blocksModel.create(type, "user", {
      x: (workspace.left - playground.left + 100 - x) / scale,
      y: (workspace.top - playground.top + 100 - y) / scale,
    });
  }

  useEditorErrors(params.id);

  useEffect(() => {
    const project = projectsModel.open(params.id);
    if (project) functionsModel.load(project);
    loadUndo(project?.id);
    setLoadedId(project?.id ?? null);
    if (!project) return;

    const save = () => projectsModel.save(functionsModel.snapshot());
    const detach = session?.attach(save);
    window.addEventListener("pagehide", save);
    return () => {
      detach?.();
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [params.id, session]);

  const project = projectsModel.projects.value.find((item) => item.id === params.id);

  function exportProject() {
    const snapshot = { ...project, ...functionsModel.snapshot() };
    const file = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    downloadFile(file, projectFilename(project.name, "json"));
  }

  function buildProgram() {
    return projectsModel.build(functionsModel.snapshot().functions);
  }

  useEffect(() => {
    document.title = project ? `${project.name} [Нерпа]` : "Проект не найден [Нерпа]";
  }, [project?.name]);

  if (!project) {
    return <div className="project missing">Проект не найден</div>;
  }
  if (loadedId !== project.id) return null;

  const backLabel = session ? "К курсу" : "Главная";
  const editor = (
    <div className="project">
      <NewBlockPanel variables={project.variables} onAdd={addBlock} />
      <div className="project-workspace" ref={workspaceRef} aria-hidden="true" />
      <div className="toolbar project-toolbar" role="group" aria-label="Действия проекта">
        <a href={session ? `/course/${session.course.value.id}` : "/"} aria-label={backLabel} title={backLabel}>
          <Icon name="home" />
        </a>
        <ToolbarButton icon="arrow-back-up" label="Отменить последнее действие" disabled={!!session || !canUndo.value} onClick={undo} />
        <VariableModal project={project} />
        <ProgramModal projectName={project.name} build={buildProgram} />
        {!session && <ProjectSettings project={project} />}
        <ToolbarButton icon="download" label="Экспортировать проект" onClick={exportProject} />
        <ErrorsModal key={project.id} projectId={project.id} />
      </div>
      <Playground playgroundRef={playgroundRef} />
      <PlaygroundToolbar playgroundRef={playgroundRef} />
      <FunctionTabs />
      {session && <LessonCoach session={session} />}
    </div>
  );
  if (!session) return editor;
  return (
    <LessonTarget.Provider value={session.highlight.value ?? ""}>
      {editor}
    </LessonTarget.Provider>
  );
}
