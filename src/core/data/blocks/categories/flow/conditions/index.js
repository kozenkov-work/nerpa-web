import { blockColors } from "../../../../colors.js";
import endOfCondition from "./endOfCondition.js";
import ifThen from "./ifThen.js";

export default {
  isCategory: true,
  label: "Условия",
  color: blockColors.flow,
  ifThen,
  endOfCondition,
}
