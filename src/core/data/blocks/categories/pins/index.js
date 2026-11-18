import { blockColors } from "../../../colors.js";
import digitalRead from "./digitalRead.js";
import digitalWrite from "./digitalWrite.js";
import pinMode from "./pinMode.js";

export default {
  isCategory: true,
  label: "Пины",
  color: blockColors.pin,
  digitalWrite,
  digitalRead,
  pinMode,
}
