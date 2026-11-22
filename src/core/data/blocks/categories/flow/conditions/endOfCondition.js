import { blockColors } from "../../../../colors.js";

export default {
  label: "Конец условия",
  color: blockColors.flow,
  inputs: {
    then: {
      type: "flow",
      label: "Тогда",
    },
    else: {
      type: "flow",
      label: "Иначе",
    },
  },
  outputs: {
    next: {
      type: "flow",
      label: "Следующая",
    },
  },
  build: () => [],
};
