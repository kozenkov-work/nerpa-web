import { useSignal } from "@preact/signals";
import Input from "@/shared/components/ui/Input";
import Icon from "@/shared/components/ui/Icon";
import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import { BLOCKS_CODE, projectTypes } from "@/core/consts/projectTypes.js";

export function NewProjectModal({ onClose, onCreate }) {
  const name = useSignal("");
  const type = useSignal(BLOCKS_CODE);
  return (
    <Modal title="Новый проект" onClose={onClose}>
      <form className="new-project" onSubmit={(event) => {
        event.preventDefault();
        onCreate(name.value, type.value);
      }}>
        <Input
          label="Название проекта"
          type="text"
          required
          autoFocus
          placeholder="Например, Светофор"
          value={name.value}
          onInput={(event) => { name.value = event.currentTarget.value; }}
        />
        <fieldset className="project-type-options">
          <legend>Тип проекта</legend>
          {Object.entries(projectTypes).map(([value, category]) => (
            <label key={value}>
              <input type="radio" name="project-type" value={value} checked={type.value === value} onChange={() => { type.value = value; }} />
              {category.icons.map((icon) => <Icon key={icon} name={icon} />)}
              {category.label}
            </label>
          ))}
        </fieldset>
        <ModalActions>
          <button type="button" onClick={onClose}>Отмена</button>
          <button type="submit" disabled={!name.value.trim()}>Создать</button>
        </ModalActions>
      </form>
    </Modal>
  );
}
