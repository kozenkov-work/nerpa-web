import Panel from "../Panel";

import { categories } from "@/core/data/blocks/index";
import { blockColors } from "@/core/data/colors";
import functionsModel from "../../models/FunctionsModel";
import Category from "./Category";

import "./style.scss";

export default function NewBlockPanel() {
  const mine = {
    isCategory: true,
    label: "Мои функции",
    color: blockColors.custom,
  };
  for (const fn of functionsModel.functions.value) {
    if (fn.fixed) continue;
    mine[fn.id] = {
      label: fn.name,
      color: blockColors.custom,
      inputs: fn.inputs,
      outputs: fn.outputs,
    };
  }

  return (
    <Panel className="new-block-panel" label="Добавление блока">
      <div className="blocks-list">
        <Category category={{ ...categories, my: mine }} />
      </div>
    </Panel>
  );
}
