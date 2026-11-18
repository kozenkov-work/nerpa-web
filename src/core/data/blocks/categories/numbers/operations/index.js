import { blockColors } from "../../../../colors.js";
import plus from "./plus.js";
import minus from "./minus.js";
import multiply from "./multiply.js";
import divide from "./divide.js";

export default {
  isCategory: true,
  label: "Операции",
  color: blockColors.number,
  plus,
  minus,
  multiply,
  divide,
};
