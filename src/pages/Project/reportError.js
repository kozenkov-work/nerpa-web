import { dispatch } from "./domainBus.js";

export function publishDiagnostic(projectId, stage, diagnostic) {
  const fact = { ...diagnostic, type: "editor:error", cause: "diagnostic", projectId, stage };
  return dispatch(fact, () => fact);
}
