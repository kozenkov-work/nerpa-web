import Input from "@/shared/components/ui/Input";
import { ModalActions } from "@/shared/components/ui/Modal";

export function EmulatorInput({ input, onSubmit }) {
  return (
    <ModalActions as="form" className="emulator-input" onSubmit={onSubmit}>
      <Input
        label={`${input.analog ? "Аналоговый вход" : "Цифровой вход"} GPIO ${input.pin}`}
        name="pinValue"
        type="number"
        min="0"
        max={input.analog ? 4095 : 1}
        step="1"
        defaultValue={input.value}
        required
      />
      <button type="submit">Продолжить</button>
    </ModalActions>
  );
}
