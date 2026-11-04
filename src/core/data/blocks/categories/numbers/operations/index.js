import { blockColors } from "@/core/data/colors";
import plus from "./plus";
import minus from "./minus";
import multiply from "./multiply";
import divide from "./divide";

export default {
  isCategory: true,
  label: "Операции",
  color: blockColors.number,
  plus,
  minus,
  multiply,
  divide,
};
