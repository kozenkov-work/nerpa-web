import Panel from "../Panel";

import { categories } from "@/core/data/blocks/index";
import { variableCategory } from "@/core/data/blocks/variableCategory";
import { pinCategory } from "@/core/data/blocks/pinCategory";
import { blockColors } from "@/core/data/colors";
import functionsModel from "../../models/FunctionsModel";
import Category from "./Category";

import "./style.scss";

const { flow, consts, numbers, booleans, strings, ...otherCategories } = categories;

export default function NewBlockPanel({ variables, onAdd }) {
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

  const palette = {
    flow,
    my: mine,
    consts,
    variables: variableCategory(variables),
    numbers,
    booleans,
    strings,
    ...otherCategories,
    pins: pinCategory(functionsModel.pins.value),
  };

  return (
    <Panel className="new-block-panel" label="Добавление блока">
      <div className="blocks-list">
        <Category category={palette} onAdd={onAdd} />
      </div>
    </Panel>
  );
}
