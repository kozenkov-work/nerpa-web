import { vmTypes } from "../../consts/valueTypes.js";
import { annotations } from "../builtins.js";
import { parts } from "./nodes.js";

export const isNumeric = (type) => type === "int" || type === "float";
export const isList = (type) => type?.base === vmTypes.array;

const names = { int: "int", float: "float", number: "число", boolean: "bool", string: "str", void: "None" };
const typeName = (type) => isList(type) ? `list[${typeName(type.element)}]` : names[type];

export function createTypeChecks({ raw, fail, variables }) {
  const types = [];

  function listOf(element) {
    let type = types.find((entry) => entry.element === element);
    if (!type) {
      type = { id: 0x1000 + types.length, base: vmTypes.array, arg: isList(element) ? element.id : vmTypes[element], element };
      types.push(type);
    }
    return type;
  }

  function allocateSlot(type) {
    return variables.push(isList(type) ? type.id : vmTypes[type]) - 1;
  }

  function parseType(node) {
    const type = annotations.get(raw(node));
    if (type) return type;
    if (node.kind === "MemberExpression") {
      const [base, open, item, close, rest] = parts(node);
      if (raw(base) === "list" && open?.kind === "[" && close?.kind === "]" && !rest) {
        return listOf(parseType(item));
      }
    }
    fail(node, "Укажите int, float, str, bool, None или список, например list[int]");
  }

  function typeOf(node) {
    const [type, extra] = parts(node);
    if (!type || extra) fail(node, "Ожидался один тип");
    return parseType(type);
  }

  function requireType(node, actual, expected) {
    if (actual === expected || (expected === "number" && isNumeric(actual))) return;
    fail(node, `Ожидалось ${typeName(expected)}, получено ${typeName(actual)}`);
  }

  return { typeOf, requireType, types, listOf, allocateSlot };
}
