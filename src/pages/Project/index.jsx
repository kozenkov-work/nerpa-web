import { useEffect, useRef, useState } from "preact/hooks";
import { useRoute } from "preact-iso";

import Playground from "./components/Playground";
import NewBlockPanel from "./components/NewBlockPanel";
import FunctionTabs from "./components/FunctionTabs";
import ProgramModal from "./components/ProgramModal";
import VariableModal from "./components/VariableModal";
import projectsModel from "./models/ProjectsModel";
import functionsModel from "./models/FunctionsModel";
import { addError } from "./models/ErrorsModel";
import ErrorsModal from "./components/ErrorsModal";
import ErrorLocation from "./components/ErrorLocation";
import { listen } from "./domainBus";
import { notify } from "@/shared/components/ui/Notification";
import Icon from "@/shared/components/ui/Icon";
import PlaygroundToolbar from "./components/Playground/Toolbar";
import ToolbarButton from "./components/ToolbarButton";
import blocksModel from "./models/BlocksModel";
import { view } from "./components/Playground/view";
import { canUndo, resetUndo, undo } from "./undo";

import "./style.scss";

export function Project() {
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

  useEffect(() => {
    const dismissErrors = new Set();
    const unsubscribe = listen((fact) => {
      if (fact.type !== "editor:error" || fact.projectId !== params.id) return;

      const clearHighlight = addError(fact);
      const dismiss = notify({
        title: fact.error.message,
        details: <ErrorLocation location={fact.location} />,
        duration: 5000,
        tone: "error",
        onDismiss: () => {
          dismissErrors.delete(dismiss);
          clearHighlight();
        },
      });
      dismissErrors.add(dismiss);
    });
    return () => {
      unsubscribe();
      for (const dismiss of dismissErrors) dismiss();
    };
  }, [params.id]);

  useEffect(() => {
    resetUndo();
    const project = projectsModel.open(params.id);
    if (project) functionsModel.load(project);
    setLoadedId(project?.id ?? null);
    if (!project) return;

    const save = () => projectsModel.save(functionsModel.snapshot());
    window.addEventListener("pagehide", save);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
    };
  }, [params.id]);

  const project = projectsModel.projects.value.find((item) => item.id === params.id);

  useEffect(() => {
    document.title = project ? `${project.name} [Нерпа]` : "Проект не найден [Нерпа]";
  }, [project?.name]);

  if (!project) {
    return <div className="project missing">Проект не найден</div>;
  }
  if (loadedId !== project.id) return null;

  return (
    <div className="project">
      <NewBlockPanel variables={project.variables} onAdd={addBlock} />
      <div className="project-workspace" ref={workspaceRef} aria-hidden="true" />
      <div className="toolbar project-toolbar" role="group" aria-label="Действия проекта">
        <a href="/" aria-label="Главная" title="Главная">
          <Icon name="home" />
        </a>
        <ToolbarButton icon="arrow-back-up" label="Отменить последнее действие" disabled={!canUndo.value} onClick={undo} />
        <VariableModal project={project} />
        <ProgramModal />
        <ErrorsModal key={project.id} projectId={project.id} />
      </div>
      <Playground playgroundRef={playgroundRef} />
      <PlaygroundToolbar playgroundRef={playgroundRef} />
      <FunctionTabs />
    </div>
  );
}
