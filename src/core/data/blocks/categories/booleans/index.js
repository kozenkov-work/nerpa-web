import { blockColors } from "@/core/data/colors";
import and from "./and";
import or from "./or";
import not from "./not";

export default {
  isCategory: true,
  label: "Логические",
  color: blockColors.boolean,
  and,
  or,
  not,
};
