import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { notify } from "@/shared/components/ui/Notification";
import { getPythonFile, pythonFilename } from "@/core/python/source.js";
import { compilePython } from "@/core/python/compile.js";
import { mainPath } from "./useProjectFiles.js";

export function useBuildProgram(project, activeFile, latestFile, openFile, sourceField) {
  const [errorLine, setErrorLine] = useState(null);
  const pendingError = useRef(null);
  const dismissBuildError = useRef(null);

  useEffect(() => () => dismissBuildError.current?.(), []);

  function showBuildError(error) {
    setErrorLine(error.line ?? null);
    dismissBuildError.current = notify({
      title: error.message,
      tone: "error",
      duration: 6000,
      onActivate: error.offset === undefined ? undefined : () => {
        if (latestFile.current.path.join("/") === pythonFilename) {
          locateBuildError(error);
        } else {
          pendingError.current = error;
          openFile(mainPath);
        }
      },
    });
  }

  function locateBuildError(error) {
    const field = sourceField.current;
    field.focus({ preventScroll: true });
    field.setSelectionRange(error.offset, error.offset);
    const style = getComputedStyle(field);
    const top = parseFloat(style.paddingTop) + (error.line - 1) * parseFloat(style.lineHeight);
    field.scrollTop = Math.max(0, top - field.clientHeight / 2);
  }

  useLayoutEffect(() => {
    const error = pendingError.current;
    if (error) {
      pendingError.current = null;
      locateBuildError(error);
    }
  }, [activeFile]);

  function clearBuildError() {
    dismissBuildError.current?.();
    dismissBuildError.current = null;
    setErrorLine(null);
  }

  function buildProgram() {
    clearBuildError();
    const file = latestFile.current;
    return compilePython(file.path.join("/") === pythonFilename ? file.source : getPythonFile(project.files, mainPath).source);
  }

  return { errorLine, showBuildError, clearBuildError, buildProgram };
}
