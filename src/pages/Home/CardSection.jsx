import { useRef } from "preact/hooks";

export function CardSection({ id, title, heading: Heading, children }) {
  const cards = useRef(null);

  function scrollCards(event) {
    if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const row = cards.current;
    const previous = row.scrollLeft;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
    const distance = event.deltaY * unit * 0.4;
    row.scrollLeft -= Math.sign(distance) * Math.max(1, Math.abs(distance));
    if (row.scrollLeft !== previous) event.preventDefault();
  }

  return (
    <section className="projects-section" aria-labelledby={id} onWheel={scrollCards}>
      <div className="projects-heading">
        <Heading id={id}>{title}</Heading>
      </div>
      <div className="project-cards" ref={cards}>{children}</div>
    </section>
  );
}
