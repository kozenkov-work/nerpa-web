import { useEffect, useRef, useState } from "preact/hooks";
import { getPythonFile, pythonFilename, updatePythonFile } from "@/core/python/source.js";
import projectsModel from "../../../models/ProjectsModel.js";
import { sameTree } from "../disk/merge.js";

export const mainPath = [pythonFilename];

export function useProjectFiles(project) {
  const [path, setPath] = useState(mainPath);
  const [source, setSource] = useState(() => getPythonFile(project.files, mainPath).source);
  const activeFile = path.join("/");
  const generated = getPythonFile(project.files, path)?.generated === true;
  const [saveRequest, setSaveRequest] = useState(0);
  const latestFile = useRef({ path, source });

  function saveSource() {
    const { path, source } = latestFile.current;
    projectsModel.savePythonFile(project.id, path, source);
  }

  useEffect(() => {
    document.title = `${project.name} [Нерпа]`;
  }, [project.name]);

  useEffect(() => {
    window.addEventListener("pagehide", saveSource);
    return () => {
      window.removeEventListener("pagehide", saveSource);
      saveSource();
    };
  }, [project.id]);

  useEffect(() => {
    const timeout = window.setTimeout(saveSource, 450);
    return () => window.clearTimeout(timeout);
  }, [source]);

  function projectSnapshot() {
    const stored = projectsModel.projects.value.find((item) => item.id === project.id);
    const file = latestFile.current;
    return updatePythonFile(stored.files, file.path, file.source);
  }

  function applyDiskFiles(files) {
    if (sameTree(files, projectSnapshot())) return;
    const updated = projectsModel.replacePythonFiles(project.id, files);
    if (updated.error) throw new Error(updated.error);
    const active = latestFile.current;
    const file = getPythonFile(updated.files, active.path);
    if (!file) selectFile(mainPath, getPythonFile(updated.files, mainPath).source);
    else if (file.source !== active.source) selectFile(active.path, file.source);
  }

  function openFile(nextPath, file = getPythonFile(project.files, nextPath)) {
    if (nextPath.join("/") === latestFile.current.path.join("/")) return;
    if (!file) return;
    saveSource();
    selectFile(nextPath, file.source);
  }

  function selectFile(nextPath, source) {
    latestFile.current = { path: nextPath, source };
    setPath(nextPath);
    setSource(source);
  }

  function createEntry(parent, name, type) {
    const result = projectsModel.addPythonEntry(project.id, parent, name, type);
    if (result.entry?.type === "file") openFile([...parent, result.entry.name], result.entry);
    return result;
  }

  function changeEntry(target, name) {
    saveSource();
    const result = projectsModel.changePythonEntry(project.id, target, name);
    const current = latestFile.current;
    if (result.files && target.every((part, index) => current.path[index] === part)) {
      if (result.path) selectFile([...result.path, ...current.path.slice(target.length)], current.source);
      else selectFile(mainPath, getPythonFile(result.files, mainPath).source);
    }
    return result;
  }

  function updateSource(value) {
    latestFile.current.source = value;
    setSource(value);
  }

  function requestSave() {
    saveSource();
    setSaveRequest((request) => request + 1);
  }

  function readSource(requested) {
    const file = latestFile.current;
    if (requested.join("/") === file.path.join("/")) return file.source;
  }

  return {
    path, source, activeFile, generated, saveRequest, latestFile, saveSource, requestSave,
    projectSnapshot, applyDiskFiles, openFile, createEntry, changeEntry, updateSource, readSource,
  };
}
