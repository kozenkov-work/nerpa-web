import { useState } from "preact/hooks";
import { useLocation, useRoute } from "preact-iso";
import { courses, curriculumErrors } from "../../core/data/lessons/index.js";
import { launch, progress, resume } from "../../models/LessonProgressModel.js";
import { createLesson } from "../../models/LessonModel.js";
import { notify } from "@/shared/components/ui/Notification";
import { BlocksEditor } from "../BlocksEditor/index.jsx";
import { CardSection } from "./CardSection.jsx";
import "./courses.scss";

export function Courses() {
  return (
    <CardSection id="courses-title" title="Обучение" heading="h2">
      {curriculumErrors.map((message) => <span key={message} role="alert">{message}</span>)}
      {courses.map((course) => {
        const data = progress(course);
        const count = data.completed.filter((id) => course.lessons.has(id)).length;
        const image = course.projects.find((item) => item.image)?.image;
        return (
          <a key={course.id} className="project-card course-card" href={`/course/${course.id}`}>
            {image && <img src={image} alt="" />}
            <strong>{course.title}</strong>
            <span className="project-type">Пройдено уроков · {count} из {course.lessons.size}</span>
            <progress value={count} max={course.lessons.size} aria-label="Прогресс курса" />
            <span className="course-action">{Object.keys(data.runs).length ? "Продолжить" : "Начать"} →</span>
          </a>
        );
      })}
    </CardSection>
  );
}

function useCourse() {
  const { params } = useRoute();
  return courses.find((item) => item.id === params.course);
}

export function CourseDetail() {
  const course = useCourse();
  const { route } = useLocation();
  if (!course) return <a href="/">Курс не найден. На главную</a>;
  const data = progress(course);

  function open(lesson, restart) {
    try {
      const run = launch(course, lesson, restart);
      if (run) route(`/lesson/${course.id}/${lesson.id}/${run.projectId}`);
    } catch {
      notify({ title: "Не удалось сохранить учебный проект", tone: "error", duration: 5000 });
    }
  }

  return (
    <div className="home course-detail">
      <a href="/">← На главную</a>
      <h1>{course.title}</h1>
      {course.projects.map((group) => (
        <section key={group.id} className="projects-section">
          <h2>{group.title}</h2>
          {group.lessons.map((id) => {
            const lesson = course.lessons.get(id);
            const done = data.completed.includes(id);
            const started = !!data.runs[id];
            const stale = started && !done && !resume(course, lesson);
            return (
              <div key={id} className="lesson-row">
                <div>
                  <strong>{lesson.title}</strong>
                  <div className="project-type">
                    {done ? "Пройден" : stale ? "Урок или проект изменился. Начни заново в новом проекте."
                      : data.currentLessonId === id ? "Текущий урок" : started ? "В процессе" : "Не начат"}
                  </div>
                </div>
                {!done && !stale && <button onClick={() => open(lesson, false)}>{started ? "Продолжить" : "Начать"}</button>}
                {started && <button onClick={() => open(lesson, true)}>Начать заново</button>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export function LessonPage() {
  const course = useCourse();
  const { params } = useRoute();
  return <Exercise key={`${params.course}/${params.lesson}/${params.id}`} course={course} params={params} />;
}

function Exercise({ course, params }) {
  const { route } = useLocation();
  const lesson = course?.lessons.get(params.lesson);
  const back = course ? `/course/${course.id}` : "/";
  const [session] = useState(() => {
    const run = lesson && resume(course, lesson);
    if (run && run.projectId === params.id) return createLesson(course, lesson, run, () => route(back));
  });
  if (!session) return <div className="home course-detail"><a href={back}>Открой курс, чтобы продолжить или начать заново</a></div>;
  return <BlocksEditor session={session} />;
}
