import "./style.scss";

export default function Panel({
  className,
  children,
  label,
}) {
  return (
    <div className="panel-wrapper">
    <div className={`panel ${className || ""}`} >
      <div className="content">
        {label && <div className="label">{label}</div>}
        {children}
      </div>
    </div>
    </div>
  );
}
