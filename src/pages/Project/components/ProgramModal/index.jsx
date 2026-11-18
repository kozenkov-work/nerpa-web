import { useSignal } from "@preact/signals";

import Modal from "@/shared/components/ui/Modal";
import ToolbarButton from "../ToolbarButton";
import functionsModel from "../../models/FunctionsModel";
import projectsModel from "../../models/ProjectsModel";
import "./style.scss";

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

function highlight(program) {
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

export default function ProgramModal() {
  const open = useSignal(false);
  const text = useSignal("");
  const copied = useSignal(false);

  function show() {
    try {
      text.value = projectsModel.build(functionsModel.snapshot().functions);
    } catch {
      return;
    }
    copied.value = false;
    open.value = true;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text.value);
      copied.value = true;
    } catch {}
  }

  return (
    <>
      <ToolbarButton icon="code" label="Собрать программу" onClick={show} />
      {open.value && (
        <Modal title="Программа" onClose={() => (open.value = false)}>
          <div className="program-preview">
            <div className="code">{highlight(text.value)}</div>
            <button type="button" className="copy" onClick={copy}>
              {copied.value ? "Скопировано" : "Скопировать"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
