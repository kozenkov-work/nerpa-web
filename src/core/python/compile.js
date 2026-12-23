import { serializeProgram } from "../serializeProgram.js";
import { readPythonSyntax } from "./syntax.js";
import { readDeclarations, rejectRecursion } from "./compiler/declarations.js";
import { createEmitter } from "./compiler/emitter.js";
import { createExpressionCompiler } from "./compiler/expressions.js";
import { functionScope } from "./compiler/scope.js";
import { createStatementCompiler } from "./compiler/statements.js";
import { createTypeChecks } from "./compiler/types.js";
import { createVariableCompiler } from "./compiler/variables.js";

export function compilePython(source) {
  const program = readPythonSyntax(source);
  const emitter = createEmitter(source);
  const { lines, variables, strings, entries, aliases, emit, mark, literal, fail } = emitter;
  const functions = new Map();
  const context = { ...emitter, ...createTypeChecks(emitter), functions, globals: new Map() };
  const expression = createExpressionCompiler(source, context);
  const variableCompiler = createVariableCompiler(context, expression);
  const { assign } = variableCompiler;
  const body = createStatementCompiler(context, expression, variableCompiler);

  emitter.validateSyntax(program);
  const declarations = readDeclarations(program, context);

  for (const fn of functions.values()) {
    for (const param of fn.params) param.slot = context.allocateSlot(param.type);
  }

  const setup = functions.get("setup");
  const emissionOrder = [...functions.values()];
  if (declarations.length) {
    emissionOrder.splice(emissionOrder.indexOf(setup), 1);
    emissionOrder.unshift(setup);
  }
  for (const fn of emissionOrder) {
    if (fn.name === "setup" || fn.name === "loop") entries[fn.name] = lines.length;
    mark(fn.label);
    if (fn === setup) {
      for (const declaration of declarations) assign(declaration, null, true);
    }
    const scope = functionScope(fn, context);
    for (const { name, type, slot } of fn.params) {
      scope.locals.set(name, { type, slot });
      scope.initialized.add(name);
    }
    const returned = fn.body && body(fn.body, scope);
    if (!returned && fn.result !== "void") fail(fn.body, `Функция «${fn.name}» должна вернуть значение на всех путях`);
    if (!returned || emitter.hasPendingLabels) {
      literal("void", 0);
      emit("RET");
    }
  }
  const visited = new Set();
  for (const fn of functions.values()) rejectRecursion(fn, fail, new Set(), visited);
  return serializeProgram({ lines, aliases, entries, types: context.types, variables, strings });
}
