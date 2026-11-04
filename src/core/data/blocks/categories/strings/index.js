import { blockColors } from "@/core/data/colors";
import operations from "./operations";
import compare from "./compare";

export default {
  isCategory: true,
  label: "Строки",
  color: blockColors.string,
  operations,
  compare,
};
