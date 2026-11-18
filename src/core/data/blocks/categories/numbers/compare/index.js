import { blockColors } from "../../../../colors.js";
import eq from "./eq.js";
import gt from "./gt.js";
import lt from "./lt.js";

export default {
  isCategory: true,
  label: "Сравнение",
  color: blockColors.number,
  eq,
  gt,
  lt,
};
