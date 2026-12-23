import { validate } from "./scenario.js";

const files = import.meta.glob(["/curriculum/*/course.json", "/curriculum/*/lessons/*.json"], { eager: true, import: "default" });
const media = import.meta.glob("/curriculum/*/assets/*.{svg,png,jpg,webp}", { eager: true, import: "default" });

function requireField(ok, where) {
  if (!ok) throw new Error(`Ошибка в учебной программе: ${where}`);
}

function unique(items, where) {
  requireField(Array.isArray(items) && items.length, where);
  const ids = new Set();
  for (const item of items) {
    requireField(typeof item?.id === "string" && /^[\w-]+$/.test(item.id)
      && !ids.has(item.id), `${where} / ${item?.id}`);
    ids.add(item.id);
  }
  return items;
}

function loadCourse([path, course]) {
  const root = `/curriculum/${course.id}`;
  requireField(path === `${root}/course.json` && course.version === 1 && course.title, path);
  const lessons = new Map();
  const projects = unique(course.projects, path).map((group) => {
    requireField(group.title && Array.isArray(group.lessons) && group.lessons.length, group.id);
    for (const id of group.lessons) {
      const lesson = files[`${root}/lessons/${id}.json`];
      requireField(lesson?.id === id && !lessons.has(id), `${path} / ${id}`);
      const requiredCaptures = validate(lesson);
      lessons.set(id, { ...lesson, groupId: group.id, requiredCaptures });
    }
    const image = media[`${root}/assets/${group.illustration}`];
    requireField(!group.illustration || image, group.illustration);
    return { ...group, image };
  });
  return { ...course, projects, lessons };
}

export const courses = [];
export const curriculumErrors = [];
for (const entry of Object.entries(files)) {
  if (!entry[0].endsWith("/course.json")) continue;
  try {
    const course = loadCourse(entry);
    unique([...courses, course], entry[0]);
    courses.push(course);
  } catch (error) {
    curriculumErrors.push(`${entry[0]} — ${error.message}`);
  }
}
