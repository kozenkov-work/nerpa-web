import { compileBranch } from "./branch.js";
import { ref } from "./emitter.js";
import { parts } from "./nodes.js";

export function createStatementCompiler(context, expression, { assign, update }) {
  const { raw, fail, emit, literal, label, mark, requireType } = context;
  function statement(node, scope) {
    switch (node.kind) {
      case "PassStatement":
      case "ScopeStatement":
        break;
      case "ImportStatement":
        fail(node, "Импорты пока не поддерживаются");
        break;
      case "AssignStatement":
        assign(node, scope);
        break;
      case "UpdateStatement":
      case "PostfixUpdate":
        update(node, scope);
        break;
      case "ExpressionStatement": {
        const [value, extra] = parts(node);
        if (value?.kind !== "CallExpression" || extra) fail(node, "Здесь ожидается вызов функции");
        expression(value, scope);
        emit("POP");
        break;
      }
      case "ReturnStatement": {
        const [, value, extra] = parts(node);
        if (extra) fail(node, "Функция может вернуть только одно значение");
        const type = value ? expression(value, scope, scope.fn.result) : "void";
        requireType(value ?? node, type, scope.fn.result);
        if (!value) literal("void", 0);
        emit("RET");
        return true;
      }
      case "IfStatement":
        return compileBranch(node, scope, context, expression, body);
      case "WhileStatement": {
        const [, condition, loopBody, extra] = parts(node);
        if (extra) fail(extra, "while с else пока не поддерживается");
        const start = label();
        const end = label();
        mark(start);
        requireType(condition, expression(condition, scope), "boolean");
        emit("JMPF", ref(end));
        if (!body(loopBody, { ...scope, initialized: new Set(scope.initialized) })) emit("JMP", ref(start));
        mark(end);
        break;
      }
      default:
        fail(node, `Конструкция пока не поддерживается: ${raw(node).split("\n")[0]}`);
    }
    return false;
  }

  function body(node, scope) {
    let returned = false;
    for (const child of parts(node)) {
      if (returned) fail(child, "Эта строка недостижима после return");
      returned = statement(child, scope);
    }
    return returned;
  }

  return body;
}
