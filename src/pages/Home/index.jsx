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

const documentationCards = [
  { href: "/docs/index.html", title: "Оглавление", icon: "book" },
  { href: "/docs/projects/python/index.html", title: "Python в Нерпе", icon: "brand-python" },
  { href: "/docs/projects/python/variables.html", title: "Переменные и типы", icon: "variable" },
  { href: "/docs/projects/python/operators.html", title: "Выражения и операции", icon: "code" },
  { href: "/docs/projects/python/strings.html", title: "Строки", icon: "book" },
  { href: "/docs/projects/python/functions.html", title: "Функции и циклы", icon: "code" },
  { href: "/docs/projects/python/builtins.html", title: "Встроенные функции", icon: "book" },
];

function CardSection({ id, title, heading: Heading, children }) {
  const cards = useRef(null);

  function scrollCards(event) {
    if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const row = cards.current;
    const previous = row.scrollLeft;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
    const distance = event.deltaY * unit * 0.4;
    row.scrollLeft -= Math.sign(distance) * Math.max(1, Math.abs(distance));
    if (row.scrollLeft !== previous) event.preventDefault();
  }

  return (
    <section className="projects-section" aria-labelledby={id} onWheel={scrollCards}>
      <div className="projects-heading">
        <Heading id={id}>{title}</Heading>
      </div>
      <div className="project-cards" ref={cards}>{children}</div>
    </section>
  );
}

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
      <CardSection id="projects-title" title="Проекты" heading="h1">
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
