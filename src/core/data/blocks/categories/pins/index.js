import { blockColors } from "@/core/data/colors";
import digitalRead from "./digitalRead";
import digitalWrite from "./digitalWrite";
import pinMode from "./pinMode";

export default {
  isCategory: true,
  label: "Пины",
  color: blockColors.pin,
  digitalWrite,
  digitalRead,
  pinMode,
}
