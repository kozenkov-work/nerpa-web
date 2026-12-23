import { vmTypes } from "./consts/valueTypes.js";
import { formatHex } from "./formatHex.js";

function formatConstant(type, value) {
  if (type === vmTypes.int) {
    if (!Number.isInteger(value) || value < -0x80000000 || value > 0x7FFFFFFF) {
      throw new RangeError("Целая константа вне диапазона int32");
    }
    return formatHex(value >>> 0, 8);
  }
  if (type === vmTypes.float) {
    const bytes = new DataView(new ArrayBuffer(4));
    bytes.setFloat32(0, value);
    return formatHex(bytes.getUint32(0), 8);
  }
  if (type === vmTypes.array) return formatHex(value, 4);
  return type === vmTypes.string ? formatHex(value) : value;
}

export function binaryBuilder(lines, aliases = {}) {
  const labels = {};

  lines.forEach((line, index) => {
    labels[line.id] = index;
  });

  for (const [alias, lineId] of Object.entries(aliases)) {
    labels[alias] = labels[lineId];
  }

  return lines
    .map((line, index) => {
      const args = line.args.map((arg) => (arg?.label ? labels[arg.label] : arg));
      if (line.instruction === "CONST") {
        args[1] = formatConstant(args[0], args[1]);
        args[0] = formatHex(args[0], 2);
      } else if (line.instruction === "HOST" || line.instruction === "OP") {
        args[0] = formatHex(args[0], line.instruction === "HOST" ? 2 : 4);
      }
      const suffix = args.length ? ` ${args.join(" ")}` : "";
      return `${index}:${line.instruction}${suffix}`;
    })
    .join("\n");
}
