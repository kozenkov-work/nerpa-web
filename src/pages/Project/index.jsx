import { useEffect } from "preact/hooks";
import { useRoute } from "preact-iso";

import Playground from "./components/Playground";
import NewBlockPanel from "./components/NewBlockPanel";
import FunctionTabs from "./components/FunctionTabs";
import ProgramModal from "./components/ProgramModal";
import projectsModel from "./models/ProjectsModel";
import functionsModel from "./models/FunctionsModel";

import "./style.scss";

export function Project() {
  const { params } = useRoute();

  useEffect(() => {
    const project = projectsModel.open(params.id);
    if (project) functionsModel.load(project);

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

  return (
    <div className="project">
      <NewBlockPanel />
      <div className="toolbar">
        <a href="/">Главная</a>
        <ProgramModal />
      </div>
      <Playground />
      <FunctionTabs />
    </div>
  );
}
