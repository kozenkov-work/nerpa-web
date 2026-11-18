import assert from "node:assert/strict";
import blocks from "../src/pages/Project/models/BlocksModel.js";
import functions from "../src/pages/Project/models/FunctionsModel.js";
import projects from "../src/pages/Project/models/ProjectsModel.js";

export function editor() {
  const { id } = projects.create("Тестовый проект");
  functions.load(projects.open(id));

  function wire(from, output, to, input) {
    assert.ok(blocks.connect(from, output, to, input).ok, `Не удалось соединить ${output} → ${input}`);
  }

  function build() {
    return projects.build(functions.snapshot().functions);
  }

  return {
    add(type, fields) {
      const { fact } = blocks.create(type);
      if (fields) blocks.update(fact.id, fields);
      return fact.id;
    },
    wire,
    flow(...ids) {
      for (let i = 1; i < ids.length; i++) wire(ids[i - 1], "next", ids[i], "prev");
    },
    variable(name, type = "number") {
      const variable = projects.createVariable(id, name, type);
      assert.ok(variable, `Не удалось создать переменную «${name}»`);
      return { get: `variables-get-${variable.id}`, set: `variables-set-${variable.id}` };
    },
    fn(name, inputs = {}, result = "number") {
      const ports = Object.fromEntries(Object.entries(inputs).map(([label, type]) => [label, { label, type }]));
      const { fact } = functions.create(name, ports, { label: "Результат", type: result });
      return { id: fact.id, call: `my-${fact.id}` };
    },
    select: (id) => functions.select(id),
    snapshot: () => functions.snapshot(),
    build,
    code() {
      return build().split("*code")[1].trim().split("\n").filter(Boolean).map((row) => row.replace(/^\d+:/, ""));
    },
  };
}
