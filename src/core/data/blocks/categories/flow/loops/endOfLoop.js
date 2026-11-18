import { blockColors } from "../../../../colors.js";

export default {
  label: "Конец цикла",
  color: blockColors.flow,
  inputs: {
    end: {
      label: "Конец тела",
      type: "flow",
    },
  },
  outputs: {},
  // Терминатор тела: JMP назад эмитит whileDo после bodyLines
  build: () => [],
};

