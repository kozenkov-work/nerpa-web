import "./style.scss";

export default function ErrorLocation({ location, onSelectFunction }) {
  if (!location.length) return null;

  return (
    <ol className="error-location" aria-label="Место ошибки">
      {location.map(({ kind, id, label }) => (
        <li key={`${kind}:${id}`}>
          {kind === "function" && onSelectFunction ? (
            <button type="button" onClick={() => onSelectFunction(id)}>{label}</button>
          ) : label}
        </li>
      ))}
    </ol>
  );
}
