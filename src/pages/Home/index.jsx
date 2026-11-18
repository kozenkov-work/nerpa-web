import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { useLocation } from "preact-iso";

import Input from "@/shared/components/ui/Input";
import Modal from "@/shared/components/ui/Modal";
import projectsModel from "../Project/models/ProjectsModel";
import "./style.scss";

export function Home() {
  const { route } = useLocation();
  const creating = useSignal(false);
  const name = useSignal("");
  const addButton = useRef(null);

  useEffect(() => {
    document.title = "Главная [Нерпа]";
  }, []);

  function openCreate() {
    name.value = "";
    creating.value = true;
  }

  function closeCreate() {
    creating.value = false;
    addButton.current?.focus();
  }

  function create(event) {
    event.preventDefault();
    const project = projectsModel.create(name.value);
    if (!project) return;
    creating.value = false;
    route(`/project/${project.id}`);
  }

  return (
    <div className="home">
      <section className="projects-section" aria-labelledby="projects-title">
        <h1 id="projects-title">Проекты</h1>
        <div className="project-cards">
          {projectsModel.projects.value.map((project) => (
            <a key={project.id} className="project-card" href={`/project/${project.id}`} title={project.name}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
              <span className="project-name">{project.name}</span>
            </a>
          ))}
          <button type="button" className="project-card project-add" ref={addButton} onClick={openCreate}>
            <span className="project-plus" aria-hidden="true">+</span>
            <span>Новый проект</span>
          </button>
        </div>
      </section>
      {creating.value && (
        <Modal title="Новый проект" onClose={closeCreate}>
          <form className="new-project" onSubmit={create}>
            <label>
              Название проекта
              <Input
                type="text"
                required
                autoFocus
                placeholder="Например, Светофор"
                value={name.value}
                onInput={(event) => { name.value = event.currentTarget.value; }}
              />
            </label>
            <div className="actions">
              <button type="button" onClick={closeCreate}>Отмена</button>
              <button type="submit" disabled={!name.value.trim()}>Создать</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
