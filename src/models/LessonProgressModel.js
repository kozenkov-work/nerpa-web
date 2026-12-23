import { signal } from "@preact/signals";
import projectsModel from "./ProjectsModel.js";

const key = "nerpa:lessons:v1";
const empty = { completed: [], runs: {}, projects: {} };

function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}

const records = signal(read());

export function progress(course) {
  const data = records.value[course.id];
  return Array.isArray(data?.completed) && data.runs && data.projects ? data : empty;
}

export function commit(course, lesson, run) {
  const data = progress(course);
  const done = lesson.nodes[run.nodeId].terminal === true;
  const completed = data.completed.filter((id) => id !== lesson.id);
  if (done) completed.push(lesson.id);
  const next = {
    ...records.value,
    [course.id]: {
      completed,
      currentLessonId: done ? null : lesson.id,
      projects: { ...data.projects, [lesson.groupId]: run.projectId },
      runs: { ...data.runs, [lesson.id]: run },
    },
  };
  localStorage.setItem(key, JSON.stringify(next));
  records.value = next;
}

function workspace(course, lesson, id) {
  return projectsModel.projects.value.find((item) => item.id === id && item.type === lesson.editor
    && item.practice?.courseId === course.id && item.practice.groupId === lesson.groupId);
}

export function resume(course, lesson) {
  const run = progress(course).runs[lesson.id];
  if (!run?.nodeId || run.version !== lesson.version || !run.captured || !run.blocks
    || run.schema !== JSON.stringify(lesson) || !Object.hasOwn(lesson.nodes, run.nodeId)
    || lesson.nodes[run.nodeId].terminal) return;
  const project = workspace(course, lesson, run.projectId);
  if (!project) return;
  if (progress(course).completed.includes(lesson.id)) return;
  if (!Array.isArray(run.variables ?? []) || !Array.isArray(run.editable ?? [])) return;
  function owner(id) {
    return project.functions.find((fn) => Object.hasOwn(fn.blocks, id)
      && (!run.owners || run.owners[id] === fn.id));
  }
  for (const variable of run.variables ?? []) {
    if (!variable || !project.variables.some((item) => item.id === variable.id && item.name === variable.name && item.type === variable.type)) return;
  }
  for (const id of run.editable ?? []) {
    const fn = owner(id);
    const policy = lesson.interactions?.[lesson.nodes[run.nodeId].interaction];
    if (!fn || !policy?.practice || policy.transitions.find((edge) => edge.when)?.when.function !== fn.id
      || !run.practiceBlocks?.[id] || JSON.stringify(fn.blocks[id]) !== JSON.stringify(run.practiceBlocks[id])) return;
  }
  for (const name of lesson.requiredCaptures?.get(run.nodeId) ?? []) {
    if (!Object.hasOwn(run.captured, name)) return;
  }
  for (const [name, fields] of Object.entries(run.blocks)) {
    const id = run.captured[name];
    const fn = owner(id);
    if (!fn?.positions[id] || !fields?.type || !Object.entries(fields).every(([key, value]) =>
      JSON.stringify(fn.blocks[id][key]) === JSON.stringify(value))) return;
  }
  return run;
}

export function launch(course, lesson, restart = false) {
  const data = progress(course);
  if (!restart && data.runs[lesson.id]) {
    const run = resume(course, lesson);
    if (run) commit(course, lesson, run);
    return run;
  }
  const group = course.projects.find((item) => item.id === lesson.groupId);
  const existing = !restart && workspace(course, lesson, data.projects[group.id]);
  const project = existing || projectsModel.create(`Практика · ${group.title}`, lesson.editor, {
    courseId: course.id, groupId: group.id,
  });
  const run = {
    projectId: project.id, version: lesson.version, schema: JSON.stringify(lesson),
    nodeId: lesson.start, captured: {}, blocks: {},
  };
  commit(course, lesson, run);
  return run;
}
