import { PYTHON_CODE } from "../../core/consts/projectTypes.js";
import { changePythonEntry, createPythonEntry, normalizePythonFiles, updatePythonFile, validPythonFiles } from "../../core/python/source.js";

export function pythonProjects({ projects, persist }) {
  function editPythonFiles(id, edit) {
    const project = projects.value.find((item) => item.id === id);
    if (project?.type !== PYTHON_CODE) return { error: "Проект не найден." };
    const result = edit(project.files);
    if (result.files) {
      persist(projects.value.map((item) => item.id === id ? { ...item, files: result.files } : item));
    }
    return result;
  }

  return {
    replacePythonFiles(id, files) {
      if (!validPythonFiles(files)) return { error: "В папке есть недопустимые имена или конфликт с main.py." };
      return editPythonFiles(id, () => ({ files: normalizePythonFiles(files) }));
    },
    addPythonEntry(id, parent, name, type) {
      return editPythonFiles(id, (files) => createPythonEntry(files, parent, name, type));
    },
    changePythonEntry(id, path, name) {
      return editPythonFiles(id, (files) => changePythonEntry(files, path, name));
    },
    savePythonFile(id, path, source) {
      const project = projects.value.find((item) => item.id === id);
      if (project?.type !== PYTHON_CODE) return;
      const files = updatePythonFile(project.files, path, source);
      if (files === project.files) return;
      persist(projects.value.map((item) => item.id === id ? { ...item, files } : item));
    },
  };
}
