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
      const suffix = args.length ? ` ${args.join(" ")}` : "";
      return `${index}:${line.instruction}${suffix}`;
    })
    .join("\n");
}
