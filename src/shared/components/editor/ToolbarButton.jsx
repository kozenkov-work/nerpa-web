import Icon from "@/shared/components/ui/Icon";
import "./toolbar.scss";

export default function ToolbarButton({ icon, label, children, onClick, disabled }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}
