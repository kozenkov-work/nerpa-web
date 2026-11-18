import { blockColors } from "../../../colors.js";
import operations from "./operations/index.js";
import compare from "./compare/index.js";

export default {
  isCategory: true,
  label: "Числа",
  color: blockColors.number,
  operations,
  compare,
};
