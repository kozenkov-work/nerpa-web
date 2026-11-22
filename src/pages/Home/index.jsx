import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { useLocation } from "preact-iso";

import Input from "@/shared/components/ui/Input";
import Icon from "@/shared/components/ui/Icon";
import Modal from "@/shared/components/ui/Modal";
import { notify } from "@/shared/components/ui/Notification";
import { BLOCKS_CODE, projectTypes } from "@/core/consts/projectTypes.js";
import projectsModel from "../../models/ProjectsModel.js";
import "./style.scss";

export function Home() {
  const { route } = useLocation();
  const creating = useSignal(false);
  const name = useSignal("");
  const type = useSignal(BLOCKS_CODE);
  const addButton = useRef(null);
  const importInput = useRef(null);

  useEffect(() => {
    document.title = "Главная [Нерпа]";
  }, []);

  function openCreate() {
    name.value = "";
    type.value = BLOCKS_CODE;
    creating.value = true;
  }

  function closeCreate() {
    creating.value = false;
    addButton.current?.focus();
  }

  function create(event) {
    event.preventDefault();
    const project = projectsModel.create(name.value, type.value);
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
      <section className="projects-section" aria-labelledby="projects-title">
        <h1 id="projects-title">Проекты</h1>
        <div className="project-cards">
          {projectsModel.projects.value.map((project) => {
            const category = Object.hasOwn(projectTypes, project.type) ? projectTypes[project.type] : null;
            return (
              <a key={project.id} className="project-card" href={`/project/${project.id}`} title={project.name}>
                <span className="project-icons">
                  {category?.icons.map((icon) => <Icon key={icon} name={icon} size={24} />)}
                </span>
                <span className="project-card-caption">
                  <span className="project-name">{project.name}</span>
                  <span className="project-type">{category?.label ?? project.type}</span>
                </span>
              </a>
            );
          })}
          <button type="button" className="project-card project-add" ref={addButton} onClick={openCreate}>
            <span className="project-plus" aria-hidden="true">+</span>
            <span>Новый проект</span>
          </button>
          <button type="button" className="project-card project-add" onClick={() => importInput.current?.click()}>
            <Icon name="upload" size={28} />
            <span>Импорт проекта</span>
          </button>
        </div>
        <input type="file" ref={importInput} accept=".json,application/json" hidden onChange={importProject} />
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
            <fieldset className="project-type-options">
              <legend>Тип проекта</legend>
              {Object.entries(projectTypes).map(([value, category]) => (
                <label key={value}>
                  <input type="radio" name="project-type" value={value} checked={type.value === value} onChange={() => { type.value = value; }} />
                  {category.icons.map((icon) => <Icon key={icon} name={icon} />)}
                  {category.label}
                </label>
              ))}
            </fieldset>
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
