import Icon from "@/shared/components/ui/Icon";
import { ContextMenu } from "../ContextMenu.jsx";

export function SourceMenu({ menu, onClose, onAction }) {
  const { start, end, value, readOnly, canUndo, canRedo } = menu;
  const hasSelection = start !== end;
  const groups = [
    [
      { action: "undo", label: "Отменить", icon: "arrow-back-up", disabled: !canUndo },
      { action: "redo", label: "Повторить", icon: "arrow-back-up", disabled: !canRedo },
    ],
    [
      { action: "cut", label: "Вырезать", icon: "scissors", disabled: readOnly || !hasSelection },
      { action: "copy", label: "Копировать", icon: "copy", disabled: !hasSelection },
      { action: "paste", label: "Вставить", icon: "clipboard", disabled: readOnly },
    ],
    [
      { action: "selectAll", label: "Выделить всё", icon: "code", disabled: !value },
    ],
  ];
  return (
    <ContextMenu menu={menu} label="Действия с кодом" onClose={onClose}>
      {groups.map((group) => (
        <div className="python-editor-entry-menu-group" key={group[0].action}>
          {group.map(({ action, label, icon, disabled }) => (
            <button type="button" key={action} disabled={disabled} onClick={() => onAction(action)}>
              <span className={action === "redo" ? "python-editor-redo-icon" : undefined}><Icon name={icon} size={15} /></span>
              {label}
            </button>
          ))}
        </div>
      ))}
    </ContextMenu>
  );
}
