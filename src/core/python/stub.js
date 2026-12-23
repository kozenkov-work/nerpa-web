import { builtins, constants } from "./builtins.js";

export const pythonStubFilename = "nerpa.pyi";

export function buildPythonStub() {
  const types = {
    int: "_int", float: "_float", boolean: "_bool", string: "_str", void: "None",
    number: "_int | _float",
  };
  const scalar = "_int | _float | _bool | _str";
  const signatures = [...builtins].flatMap(([name, { params, result }]) => {
    if (name === "str") {
      return [
        "@overload",
        `def str(value: ${scalar}, /) -> _str: ...`,
        "@overload",
        "def str(value: _bool, when_true: _str, when_false: _str, /) -> _str: ...",
      ];
    }
    if (name === "len") return ["def len(value: list[Any], /) -> _int: ..."];
    const args = params
      ? params.map((type, index) => `arg${index + 1}: ${types[type]}`)
      : [`value: ${scalar}`];
    if (args.length) args.push("/");
    return [`def ${name}(${args.join(", ")}) -> ${types[result]}: ...`];
  });

  return [
    "# Сгенерировано Нерпой из сигнатур встроенных функций.",
    "from builtins import bool as _bool, float as _float, int as _int, str as _str",
    "from typing import Any, Final, overload",
    "",
    ...[...constants.keys()].map((name) => `${name}: Final[_int]`),
    "",
    ...signatures,
    "",
  ].join("\n");
}
