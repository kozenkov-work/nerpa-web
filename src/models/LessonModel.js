import { computed, signal } from "@preact/signals";
import { facts, transitions } from "../core/data/lessons/scenario.js";
import { lessonState, matches, resolve } from "../core/data/lessons/state.js";
import { guard, listen } from "../pages/BlocksEditor/domainBus.js";
import functionsModel from "../pages/BlocksEditor/models/FunctionsModel.js";
import projectsModel from "./ProjectsModel.js";
import { commit, progress } from "./LessonProgressModel.js";
import { normalizeFunctions } from "./projects/normalize.js";

function allows(rule, command, captured) {
  return rule.type === command.type && matches(rule.match ?? {}, command, captured)
    && (!rule.patchKeys || (command.patch && Object.keys(command.patch).every((key) => rule.patchKeys.includes(key))));
}

export function createLesson(course, lesson, initial, onFinish) {
  const run = signal(initial);
  const node = computed(() => lesson.nodes[run.value.nodeId]);
  const interaction = (item) => item.interaction && lesson.interactions[item.interaction];
  const policy = computed(() => interaction(node.value));
  const error = signal("");
  const canRetry = signal(false);
  const maxSteps = Object.keys(lesson.nodes).length;
  const highlight = computed(() => (node.value.highlight ?? policy.value?.highlight)?.split(":")
    .map((part) => resolve(part, run.value.captured)).join(":"));
  let save;
  let pending;

  function active(message = {}) {
    const data = progress(course);
    return save && projectsModel.currentId.value === initial.projectId
      && (message.projectId == null || message.projectId === initial.projectId)
      && data.currentLessonId === lesson.id && data.runs[lesson.id] === run.value
      && !data.completed.includes(lesson.id) && !node.value.terminal;
  }

  function persist(updated, mutation) {
    try {
      if (mutation && !save()) throw new Error();
      commit(course, lesson, updated);
    } catch {
      pending = () => persist(updated, mutation);
      canRetry.value = true;
      error.value = "Не удалось сохранить урок. Освободи место в браузере и повтори сохранение.";
      return;
    }
    pending = null;
    canRetry.value = false;
    error.value = "";
    run.value = updated;
    if (node.value.terminal) queueMicrotask(() => {
      if (save && projectsModel.currentId.value === initial.projectId
        && progress(course).runs[lesson.id] === updated) onFinish();
    });
  }

  function accept(event, message = {}, mutation = false) {
    if (!active(message) || pending) return;
    const project = functionsModel.snapshot();
    const state = lessonState(project);
    const payload = state.describe(message);
    const current = run.value;
    const edge = transitions(node.value, policy.value).find((item) => item.event === event
      && matches(item.match ?? {}, payload, current.captured));
    const rejected = event === "command:rejected";
    if (!edge && !mutation && event && event !== "function:selected") return;

    const captured = { ...current.captured };
    const blocks = { ...current.blocks };
    const updated = { ...current, captured, blocks, editable: [...(current.editable ?? [])] };
    function enter(to) {
      if (lesson.nodes[to].interaction !== lesson.nodes[updated.nodeId].interaction) updated.editable = [];
      updated.nodeId = to;
    }
    if (policy.value?.practice && event === "block:created") updated.editable.push(payload.id);
    if (event === "block:removed") updated.editable = updated.editable.filter((id) => id !== payload.id);
    for (const [name, field] of Object.entries(edge?.capture ?? {})) {
      if (!Object.hasOwn(payload, field)) {
        error.value = `В событии ${event} нет поля ${field}.`;
        return;
      }
      captured[name] = payload[field];
      delete blocks[name];
      if (event === "block:created" && field === "id") blocks[name] = { type: payload.blockType };
    }
    if (edge) enter(edge.to);
    const visited = new Set();
    while (!rejected) {
      const item = lesson.nodes[updated.nodeId];
      const rules = interaction(item);
      if (visited.has(item) || visited.size >= maxSteps) {
        error.value = "В уроке зациклились автоматические переходы.";
        return;
      }
      visited.add(item);
      let next;
      for (const option of transitions(item, rules)) {
        if (!option.when) continue;
        const bindings = state.evaluate(option.when, updated, rules?.practice);
        if (!bindings) continue;
        for (const [key, id] of Object.entries(bindings)) {
          captured[key] = id;
          delete blocks[key];
          if (option.when.all?.some((part) => part.findBlock?.bind === key)) blocks[key] = {};
        }
        next = option.to;
        break;
      }
      if (!next) break;
      enter(next);
    }
    if (!mutation && !edge && updated.nodeId === current.nodeId) return;
    const saved = normalizeFunctions(project.functions);
    updated.owners = {};
    function savedBlock(id) {
      const owner = saved.find((fn) => Object.hasOwn(fn.blocks, id));
      if (!owner) return;
      updated.owners[id] = owner.id;
      return owner.blocks[id];
    }
    for (const name of Object.keys(blocks)) {
      const id = captured[name];
      const block = savedBlock(id);
      if (block) blocks[name] = block;
      else if (event === "block:removed" && id === payload.id) delete blocks[name];
    }
    updated.practiceBlocks = Object.fromEntries(updated.editable.map((id) => [id, savedBlock(id)]));
    updated.variables = project.variables.filter((item) => Object.values(captured).includes(item.id));
    persist(updated, mutation);
  }

  function attach(snapshot) {
    save = snapshot;
    const removeGuard = guard((command) => {
      if (!active(command)) return;
      if (pending || command.type === "editor:undo") return false;
      if (command.cause !== "user" || ["function:select", "editor:error"].includes(command.type)) return;
      const state = lessonState(functionsModel.snapshot());
      const rules = policy.value;
      if (rules?.practice && state.permits(rules.transitions.find((edge) => edge.when).when, run.value, command)) return;
      if (rules?.allow.some((rule) => allows(rule, state.describe(command), run.value.captured))) return;
      accept("command:rejected", command);
      return false;
    });
    const removeListener = listen((fact) => {
      if (fact.type === "function:selected") {
        if (fact.id === functionsModel.activeId.value) accept(fact.cause === "user" ? fact.type : undefined, fact);
      } else if (fact.cause === "user" && facts.has(fact.type)) accept(fact.type, fact, true);
    });
    accept();
    return () => {
      removeGuard();
      removeListener();
      save = null;
    };
  }

  return {
    course: signal(course), lesson: signal(lesson), node, highlight, error, canRetry, attach,
    retry() { if (active()) pending?.(); },
    captured: computed(() => run.value.captured),
    button(source, event) {
      if (node.value === source && source.content.some((part) => part.type === "button" && part.event === event)) {
        accept(`button:${event}`);
      }
    },
  };
}
