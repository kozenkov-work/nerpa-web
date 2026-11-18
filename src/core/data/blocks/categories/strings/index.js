import { blockColors } from "../../../colors.js";
import operations from "./operations/index.js";
import compare from "./compare/index.js";
import conversions from "./conversions/index.js";

export default {
  isCategory: true,
  label: "Строки",
  color: blockColors.string,
  operations,
  compare,
  conversions,
};
