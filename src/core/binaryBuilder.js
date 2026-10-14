export function binaryBuilder(lines) {
  const labels = {};

  return lines.reduce((program, line, index) => {
    labels[line.id] = index;

    const args = line.args.map((arg) => {
      if (arg.label) return labels[arg.label];

      return arg;
    });

    return `${program}\n${index}:${line.instruction} ${args.join(" ")}`;
  }, "");
}
