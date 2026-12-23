import { valueTypes } from "../../core/consts/valueTypes.js";

export function variableDraft(variables, name, type, id) {
  const title = name.trim();
  if (!title || !Object.hasOwn(valueTypes, type)) return;
  if (variables.some((variable) => variable.id !== id && variable.name === title)) return;
  return { name: title, type };
}
