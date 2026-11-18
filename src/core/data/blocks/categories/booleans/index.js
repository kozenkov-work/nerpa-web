import { blockColors } from "../../../colors.js";
import and from "./and.js";
import or from "./or.js";
import not from "./not.js";

export default {
  isCategory: true,
  label: "Логические",
  color: blockColors.boolean,
  and,
  or,
  not,
};
