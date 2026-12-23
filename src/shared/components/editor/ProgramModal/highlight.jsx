function paint(text) {
  const parts = [];
  const pattern = /"(?:\\.|[^"\\])*"/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(<span className="string">{match[0]}</span>);
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function highlight(program) {
  return program.split("\n").map((line, index) => {
    if (!line) return <div className="line" key={index} />;
    if (line.startsWith("*")) {
      return (
        <div className="line section" key={index}>
          {line}
        </div>
      );
    }

    const match = line.match(/^(\d+):(.*)$/);
    if (!match) return <div className="line" key={index}>{line}</div>;

    if (/^\d+$/.test(match[2])) {
      return (
        <div className="line" key={index}>
          <span className="num">{match[1]}</span>:<span className="num">{match[2]}</span>
        </div>
      );
    }

    if (match[2].startsWith('"')) {
      return (
        <div className="line" key={index}>
          <span className="num">{match[1]}</span>:<span className="string">{match[2]}</span>
        </div>
      );
    }

    const operation = match[2].match(/^(\S+)(.*)$/);
    return (
      <div className="line" key={index}>
        <span className="num">{match[1]}</span>:<span className="op">{operation[1]}</span>
        {paint(operation[2])}
      </div>
    );
  });
}
