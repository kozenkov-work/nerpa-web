import assert from "node:assert/strict";
import test from "node:test";
import { editor } from "./editor.js";

test("граф из моделей собирается в байткод", () => {
  const { add, wire, flow, code } = editor();
  const print = add("flow-debugPrint");
  flow(add("flow-functions-start"), print, add("flow-functions-end"));
  wire(add("consts-string", { value: "Нерпа" }), "value", print, "message");
  assert.deepEqual(code(), ["CONST 2 0", "HOST 0", "RET", "RET"]);
});
