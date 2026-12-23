import mathOps from "../../consts/mathOps.js";
import { ref } from "./emitter.js";
import { isNumeric } from "./types.js";

export function createStringCompiler(source, { raw, fail, literal, strings, emit, label, mark, requireType }, expression) {
  function decodeString(node, text, formatted = false) {
    return text.replace(formatted ? /\\([\s\S])|\{\{|\}\}|[{}]/g : /\\([\s\S])/g, (token, escape) => {
      if (token === "{{" || token === "}}") return token[0];
      if (!escape) fail(node, "Фигурные скобки в тексте f-строки нужно удваивать");
      if (escape === "n") return "\n";
      if (escape === '"' || escape === "'" || escape === "\\") return escape;
      fail(node, "Неподдерживаемая escape-последовательность в строке");
    });
  }

  function stringValue(node) {
    const token = raw(node);
    const quote = token[0];
    if ((quote !== '"' && quote !== "'") || token.startsWith(quote.repeat(3))) {
      fail(node, "Поддерживаются обычные строки в одинарных или двойных кавычках");
    }
    return decodeString(node, token.slice(1, -1));
  }

  function stringLiteral(value) {
    return literal("string", strings.push(value) - 1);
  }

  function formattedString(node, scope) {
    const prefix = raw(node).slice(0, 2).toLowerCase();
    if ((prefix !== "f'" && prefix !== 'f"') || raw(node).slice(1).startsWith(prefix[1].repeat(3))) {
      fail(node, "Поддерживаются простые f-строки в одинарных или двойных кавычках");
    }
    let cursor = node.from + 2;
    let hasValue = false;
    function appendText(end) {
      if (end === cursor && hasValue) return;
      stringLiteral(decodeString(node, source.slice(cursor, end), true));
      if (hasValue) emit("OP", mathOps.addString);
      hasValue = true;
    }
    for (const replacement of node.children) {
      if (replacement.kind !== "FormatReplacement") continue;
      const items = replacement.children.filter((child) => child.kind !== "{" && child.kind !== "}");
      const [value, extra] = items;
      if (!value || extra || source.slice(value.to, replacement.to - 1).trim()) {
        fail(replacement, "В подстановке f-строки допустимо одно выражение без формата");
      }
      appendText(replacement.from);
      const type = expression(value, scope);
      if (type === "void") {
        emit("POP");
        stringLiteral("None");
      } else if (isNumeric(type)) emit("OP", mathOps[type].toString);
      else if (type === "boolean") {
        const whenFalse = label();
        const end = label();
        emit("JMPF", ref(whenFalse));
        stringLiteral("True");
        emit("JMP", ref(end));
        mark(whenFalse);
        stringLiteral("False");
        mark(end);
      } else requireType(value, type, "string");
      emit("OP", mathOps.addString);
      cursor = replacement.to;
    }
    appendText(node.to - 1);
    return "string";
  }

  return { stringValue, stringLiteral, formattedString };
}
