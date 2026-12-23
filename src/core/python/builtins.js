export const annotations = new Map([
  ["int", "int"], ["float", "float"], ["bool", "boolean"], ["str", "string"], ["None", "void"],
]);

export const builtins = new Map([
  ["debug_print", { params: ["string"], result: "void" }],
  ["pin_mode", { params: ["int", "int"], result: "void" }],
  ["digital_write", { params: ["int", "boolean"], result: "void" }],
  ["digital_read", { params: ["int"], result: "boolean" }],
  ["analog_write", { params: ["int", "int"], result: "void" }],
  ["analog_read", { params: ["int"], result: "int" }],
  ["time_delay", { params: ["int"], result: "void" }],
  ["time_millis", { params: [], result: "int" }],
  ["number_to_string", { params: ["number"], result: "string" }],
  ["str", { result: "string" }],
  ["int", { result: "int" }],
  ["float", { result: "float" }],
  ["bool", { result: "boolean" }],
  ["len", { result: "int" }],
]);

export const constants = new Map([["INPUT", 0], ["OUTPUT", 1], ["INPUT_PULLUP", 2], ["INPUT_PULLDOWN", 3]]);
