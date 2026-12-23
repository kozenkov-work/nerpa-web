import { createContext } from "preact";
import { useContext } from "preact/hooks";
import neutral from "@/assets/nerpa/neutral.svg";
import happy from "@/assets/nerpa/happy.svg";
import thinking from "@/assets/nerpa/thinking.svg";
import pointing from "@/assets/nerpa/pointing.svg";
import "./style.scss";

const poses = { neutral, happy, thinking, pointing };

export const LessonTarget = createContext(null);

export function useLessonTarget() {
  const active = useContext(LessonTarget);
  return (id) => active == null ? undefined : {
    "data-lesson-target": id,
    "data-lesson-highlight": active === id ? "true" : undefined,
  };
}

export function LessonCoach({ session }) {
  const node = session.node.value;
  if (node.terminal) return null;
  return (
    <aside className="lesson-coach" aria-label={session.lesson.value.title} aria-live="polite">
      <div className="lesson-bubble">
        {node.content.map((part, index) => part.type === "text"
          ? <span key={index}>{part.value}</span>
          : <button key={index} onClick={() => session.button(node, part.event)}>{part.label}</button>)}
        {session.error.value && <span role="alert">{session.error.value}
          {session.canRetry.value && <button onClick={session.retry}>Повторить сохранение</button>}
        </span>}
      </div>
      <img src={poses[node.pose]} alt="" />
    </aside>
  );
}
