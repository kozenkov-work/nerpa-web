import { blockColors } from "@/core/data/colors";
import conditions from "./conditions";
import functions from "./functions";
import loops from "./loops";

export default {
  isCategory: true,
  label: "Поток",
  color: blockColors.flow,
  conditions,
  loops,
  functions
}
