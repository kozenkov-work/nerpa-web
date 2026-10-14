import digitalRead from "./digitalRead";
import digitalWrite from "./digitalWrite";
import pinMode from "./pinMode";

export default {
  isCategory: true,
  label: "Пины",
  digitalWrite,
  digitalRead,
  pinMode,
}
