import boolean from "./boolean.js";
import { numericConstant } from "./number.js";
import string from "./string.js";
import { valueTypes } from "../../../../consts/valueTypes.js";
import { blockColors } from "../../../colors.js";

export default {
  isCategory: true,
  label: "Значения",
  int: numericConstant("int"),
  float: numericConstant("float"),
  boolean,
  string,
  none: {
    label: "None",
    color: blockColors.none,
    inputs: {},
    outputs: { value: { type: "none", label: "Значение" } },
    build: ({ lineBuilder }) => [lineBuilder().instruction("CONST").arg(valueTypes.none).arg(0).line],
  },
};
