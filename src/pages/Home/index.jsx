import { useEffect } from "preact/hooks";

import projectsModel from "../Project/models/ProjectsModel";
import "./style.scss";

export function Home() {
  useEffect(() => {
    document.title = "Главная [Нерпа]";
  }, []);

  return (
    <div className="home">
      <h1>Проекты</h1>
      <div className="projects">
        {projectsModel.projects.value.map((project) => (
          <a key={project.id} href={`/project/${project.id}`}>
            {project.name}
          </a>
        ))}
      </div>
    </div>
  );
}
