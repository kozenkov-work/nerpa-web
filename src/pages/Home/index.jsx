import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { useLocation } from "preact-iso";

import Icon from "@/shared/components/ui/Icon";
import { ProjectSettings } from "@/shared/components/editor/ProjectSettings.jsx";
import { notify } from "@/shared/components/ui/Notification";
import { projectTypes } from "@/core/consts/projectTypes.js";
import projectsModel from "../../models/ProjectsModel.js";
import { CardSection } from "./CardSection.jsx";
import { Courses } from "./Courses.jsx";
import { documentationCards } from "./documentationCards.js";
import { NewProjectModal } from "./NewProjectModal.jsx";
import "./style.scss";

export function Home() {
  const { route } = useLocation();
  const creating = useSignal(false);
  const addButton = useRef(null);
  const importInput = useRef(null);

  useEffect(() => {
    document.title = "Главная [Нерпа]";
  }, []);

  function closeCreate() {
    creating.value = false;
    addButton.current?.focus();
  }

  function create(name, type) {
    const project = projectsModel.create(name, type);
    if (!project) return;
    creating.value = false;
    route(`/project/${project.id}`);
  }

  async function importProject(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    input.value = "";
    if (!file) return;

    try {
      const project = projectsModel.importProject(await file.text());
      if (project) {
        route(`/project/${project.id}`);
        return;
      }
      notify({ title: "Файл не содержит корректный проект Нерпы", tone: "error", duration: 5000 });
    } catch {
      notify({ title: "Не удалось импортировать проект", tone: "error", duration: 5000 });
    }
  }

  return (
    <div className="home">
      <Courses />
      <CardSection id="projects-title" title="Проекты" heading="h1">
          {projectsModel.projects.value.filter((project) => !project.practice).map((project) => {
            const category = Object.hasOwn(projectTypes, project.type) ? projectTypes[project.type] : null;
            return (
              <div key={project.id} className="project-card saved-project">
                <span className="project-icons">
                  {category?.icons.map((icon) => <Icon key={icon} name={icon} size={24} />)}
                </span>
                <a className="project-card-caption" href={`/project/${project.id}`} title={project.name}>
                  <span className="project-name">{project.name}</span>
                  <span className="project-type">{category?.label ?? project.type}</span>
                </a>
                <ProjectSettings project={project} card />
              </div>
            );
          })}
          <button type="button" className="project-card project-add" ref={addButton} onClick={() => { creating.value = true; }}>
            <span className="project-plus" aria-hidden="true">+</span>
            <span>Новый проект</span>
          </button>
          <button type="button" className="project-card project-add" onClick={() => importInput.current?.click()}>
            <Icon name="upload" size={28} />
            <span>Импорт проекта</span>
          </button>
      </CardSection>
      <CardSection id="documentation-title" title="Документация" heading="h2">
          {documentationCards.map(({ href, title, icon }) => (
            <a key={href} className="project-card" href={href} target="_top">
              <Icon name={icon} size={24} />
              <span className="project-name">{title}</span>
            </a>
          ))}
      </CardSection>
      <input type="file" ref={importInput} accept=".json,application/json" hidden onChange={importProject} />
      {creating.value && <NewProjectModal onClose={closeCreate} onCreate={create} />}
    </div>
  );
}
