import { blockColors } from "@/core/data/colors";
import eq from "./eq";
import gt from "./gt";
import lt from "./lt";

export default {
  isCategory: true,
  label: "Сравнение",
  color: blockColors.number,
  eq,
  gt,
  lt,
};
