import mathOps from "../../consts/mathOps.js";
import { vmTypes } from "../../consts/valueTypes.js";
import { parts } from "./nodes.js";
import { isList } from "./types.js";

export function createArrayCompiler(context, expression) {
  const { emit, literal, fail, raw, requireType, listOf, allocateSlot } = context;

  function listLiteral(node, scope, expected) {
    const items = parts(node).slice(1, -1);
    let type = isList(expected) ? expected : null;
    // The array must precede its elements on the stack, even when they determine its type.
    const args = emit("CONST", vmTypes.array);
    if (items.length) emit("DUP");
    for (const item of items) {
      const actual = expression(item, scope, type?.element);
      type ??= listOf(actual);
      requireType(item, actual, type.element);
    }
    if (!type) fail(node, "Укажите тип пустого списка, например values: list[int] = []");
    args.push(type.id);
    if (items.length) {
      literal("int", items.length);
      emit("OP", mathOps.array.append);
    }
    return type;
  }

  function receiver(node, scope) {
    const type = expression(node, scope);
    if (!isList(type)) fail(node, "Ожидался список");
    return type;
  }

  function indexed(node, scope, update = false) {
    const [base, open, index, close, extra] = parts(node);
    if (open?.kind !== "[" || close?.kind !== "]" || extra || node.children.some((child) => child.kind === ":" || child.kind === ",")) {
      fail(node, "Укажите один целочисленный индекс без среза");
    }
    const type = receiver(base, scope);
    requireType(index, expression(index, scope), "int");
    if (update) {
      // Keep the original pair below the read for the subsequent array_set.
      const indexSlot = allocateSlot("int");
      emit("SET", indexSlot);
      emit("DUP");
      const arraySlot = allocateSlot(type);
      emit("SET", arraySlot);
      emit("GET", indexSlot);
      emit("GET", arraySlot);
      emit("GET", indexSlot);
    }
    return {
      element: type.element,
      read() {
        emit("OP", mathOps.array.get);
        return type.element;
      },
      write: () => emit("OP", mathOps.array.set),
    };
  }

  function append(callee, args, scope) {
    const members = parts(callee);
    const base = members[0];
    const method = members.at(-1);
    if (method.kind !== "PropertyName" || raw(method) !== "append" || args.length !== 1) {
      fail(callee, "Поддерживается вызов список.append(значение)");
    }
    const type = receiver(base, scope);
    requireType(args[0], expression(args[0], scope, type.element), type.element);
    literal("int", 1);
    emit("OP", mathOps.array.append);
    return literal("void", 0);
  }

  function length(node, scope) {
    receiver(node, scope);
    emit("OP", mathOps.array.len);
    return "int";
  }

  return { listLiteral, indexed, append, length };
}
