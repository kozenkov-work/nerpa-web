import { blockColors } from "../../colors.js";
import { variableTypes } from "../../../consts/valueTypes.js";
import booleans from "./booleans/index.js";
import booleanText from "./strings/conversions/boolean.js";

const numeric = ["int", "float"];
const all = Object.keys(variableTypes);
const color = blockColors.operation;
const pair = { a: { type: "T", label: "А" }, b: { type: "T", label: "Б" } };

function arithmetic(label, operation) {
  const unary = operation === "neg";
  return {
    label, color,
    generics: { T: operation === "add" ? [...numeric, "string"] : numeric },
    inputs: unary ? { a: { type: "T", label: "Значение" } } : pair,
    outputs: { result: { type: "T", label: "Результат" } },
    build({ block, linesBuilder, lineBuilder, mathOps }) {
      const { a, b } = block.inputs;
      const code = a.type === "string" ? mathOps.addString : mathOps[a.type][operation];
      return [
        ...linesBuilder(a.source),
        ...(unary ? [] : linesBuilder(b.source)),
        lineBuilder().instruction("OP").arg(code).line,
      ];
    },
  };
}

function comparison(label, instruction, negate = false) {
  return {
    label, color,
    generics: { T: instruction === "EQ" ? all : numeric },
    inputs: pair,
    outputs: { result: { type: "boolean", label: "Результат" } },
    build: ({ block, linesBuilder, lineBuilder, mathOps }) => [
      ...linesBuilder(block.inputs.a.source),
      ...linesBuilder(block.inputs.b.source),
      lineBuilder().instruction(instruction).line,
      ...(negate ? [lineBuilder().instruction("OP").arg(mathOps.not).line] : []),
    ],
  };
}

const conversions = {
  int: "toInt", float: "toFloat", boolean: "toBool", string: "toString", none: "toNone",
};

export default {
  isCategory: true, label: "Операции", color,
  arithmetic: {
    isCategory: true, label: "Арифметика", color,
    add: arithmetic("Сложение", "add"),
    sub: arithmetic("Вычитание", "sub"),
    mul: arithmetic("Умножение", "mul"),
    div: arithmetic("Деление", "div"),
    mod: arithmetic("Остаток", "mod"),
    neg: arithmetic("Смена знака", "neg"),
  },
  compare: {
    isCategory: true, label: "Сравнение", color,
    eq: comparison("Равно", "EQ"),
    ne: comparison("Не равно", "EQ", true),
    lt: comparison("Меньше", "LT"),
    gt: comparison("Больше", "GT"),
    le: comparison("Меньше или равно", "GT", true),
    ge: comparison("Больше или равно", "LT", true),
  },
  booleans,
  booleanText,
  convert: {
    label: "Преобразование", color,
    generics: { T: all.filter((type) => type !== "none") },
    fields: [{
      name: "targetType", label: "В тип", defaultValue: "float",
      options: all.map((value) => ({ value, label: variableTypes[value] })),
    }],
    fabric: (block) => ({ ...block, targetType: "float" }),
    sockets: (_, { targetType = "float" } = {}) => ({
      inputs: { value: { type: "T", label: "Значение" } },
      outputs: { result: { type: targetType, label: "Результат" } },
    }),
    build({ block, linesBuilder, lineBuilder, mathOps }) {
      const { type, source } = block.inputs.value;
      const lines = linesBuilder(source);
      if (type !== block.targetType) {
        lines.push(lineBuilder().instruction("OP").arg(mathOps[type][conversions[block.targetType]]).line);
      }
      return lines;
    },
  },
};
