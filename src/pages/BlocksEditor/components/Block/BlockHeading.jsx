export function BlockHeading({ label, onRemove }) {
  return (
    <div className="heading">
      <div className="label">{label}</div>
      {onRemove && (
        <button
          type="button"
          className="remove"
          onMouseDown={(event) => {
            event.stopPropagation();
            event.preventDefault();
          }}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
