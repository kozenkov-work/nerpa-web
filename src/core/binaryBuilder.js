export function binaryBuilder(lines) {
  const labels = {};

  lines.forEach((line, index) => {
    labels[line.id] = index;
  });

  return lines
    .map((line, index) => {
      const args = line.args.map((arg) => (arg?.label ? labels[arg.label] : arg));
      const suffix = args.length ? ` ${args.join(" ")}` : "";
      return `${index}:${line.instruction}${suffix}`;
    })
    .join("\n");
}
