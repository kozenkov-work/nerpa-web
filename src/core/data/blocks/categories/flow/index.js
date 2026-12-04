import { blockColors } from "../../../colors.js";
import conditions from "./conditions/index.js";
import functions from "./functions/index.js";
import loops from "./loops/index.js";
import debugPrint from "./debugPrint.js";
import timeDelay from "./timeDelay.js";

export default {
  isCategory: true,
  label: "Поток",
  color: blockColors.flow,
  conditions,
  loops,
  functions,
  debugPrint,
  timeDelay,
}
