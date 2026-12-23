import { useEffect } from "preact/hooks";
import { notify } from "@/shared/components/ui/Notification";
import ErrorLocation from "../components/ErrorLocation";
import { listen } from "../domainBus.js";
import { addError } from "../models/ErrorsModel";

export function useEditorErrors(projectId) {
  useEffect(() => {
    const dismissErrors = new Set();
    const unsubscribe = listen((fact) => {
      if (fact.type !== "editor:error" || fact.projectId !== projectId) return;

      const clearHighlight = addError(fact);
      const dismiss = notify({
        title: fact.error.message,
        details: <ErrorLocation location={fact.location} />,
        duration: 5000,
        tone: "error",
        onDismiss: () => {
          dismissErrors.delete(dismiss);
          clearHighlight();
        },
      });
      dismissErrors.add(dismiss);
    });
    return () => {
      unsubscribe();
      for (const dismiss of dismissErrors) dismiss();
    };
  }, [projectId]);
}
