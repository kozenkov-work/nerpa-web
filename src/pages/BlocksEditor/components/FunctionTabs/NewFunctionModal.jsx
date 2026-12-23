import { useSignal } from "@preact/signals";
import Modal, { ModalActions } from "@/shared/components/ui/Modal";
import { TextInput } from "@/shared/components/ui/Input";
import Divider from "@/shared/components/ui/Divider";
import { defaultResult, flowInput, flowOutput, hasFunctionFlow } from "@/core/data/blocks/signature";
import { valueTypes } from "@/core/consts/valueTypes";
import functionsModel from "../../models/FunctionsModel";
import { FlowField } from "./FlowField.jsx";
import { FunctionPorts } from "./FunctionPorts.jsx";

function socketsObject(list) {
  return Object.fromEntries(list.map((item) => [item.id, { label: item.label, type: item.type }]));
}

function dataPorts(ports = {}) {
  return Object.entries(ports).filter(([, port]) => port.type !== "flow")
    .map(([id, { label, type }]) => ({ id, label, type }));
}

export function NewFunctionModal({ fn, onClose }) {
  const [output] = dataPorts(fn?.outputs);
  const name = useSignal(fn?.name ?? `Функция ${functionsModel.functions.value.length + 1}`);
  const inputs = useSignal(dataPorts(fn?.inputs));
  const result = useSignal(output ?? defaultResult);
  const withFlow = useSignal(fn ? hasFunctionFlow(fn) : false);
  const withResult = useSignal(!fn || Boolean(output));
  const confirming = useSignal(false);
  const editing = useSignal(null);
  const picking = useSignal(null);

  const invalidType = [...inputs.value, ...(withResult.value ? [result.value] : [])]
    .some((port) => !Object.hasOwn(valueTypes, port.type));
  const removedPort = (before, after) => Object.entries(before).some(([id, port]) => after[id]?.type !== port.type);
  const nextInputs = socketsObject(inputs.value);
  const nextOutputs = withResult.value ? socketsObject([{ id: "result", ...result.value }]) : {};
  if (withFlow.value) {
    nextInputs.prev = flowInput;
    nextOutputs.next = flowOutput;
  }

  function save() {
    const nextName = name.value.trim();
    if (!nextName || invalidType) return;
    const change = fn
      ? functionsModel.updateFunction(fn.id, nextName, nextInputs, nextOutputs)
      : functionsModel.create(nextName, socketsObject(inputs.value), withResult.value ? result.value : null, "user", withFlow.value);
    if (change.ok) onClose();
  }

  function addSocket() {
    inputs.value = [
      ...inputs.value,
      {
        id: `input-${crypto.randomUUID()}`,
        label: `Вход ${inputs.value.length + 1}`,
        type: "int",
      },
    ];
  }

  function updateInput(id, patch) {
    inputs.value = inputs.value.map((item) => (item.id === id ? { ...item, ...patch } : item));
  }

  if (confirming.value) {
    const cancel = () => { confirming.value = false; };
    return (
      <Modal title="Удалить функцию?" onClose={cancel}>
        <p>Функция «{fn.name}», её блоки и все её вызовы вместе с подключёнными проводами будут удалены из проекта.</p>
        <ModalActions>
          <button type="button" autoFocus onClick={cancel}>Отмена</button>
          <button type="button" onClick={() => {
            if (functionsModel.removeFunction(fn.id).ok) onClose();
          }}>Удалить</button>
        </ModalActions>
      </Modal>
    );
  }

  return (
    <Modal title={fn ? "Настройки функции" : "Новая функция"} width={560} onClose={onClose}>
      <form
        className="new-function"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextInput label="Имя" value={name.value} autoFocus onInput={(event) => {
          name.value = event.currentTarget.value;
        }} />
        <FunctionPorts inputs={inputs} result={result} withResult={withResult} withFlow={withFlow}
          editing={editing} picking={picking} addSocket={addSocket} updateInput={updateInput} />
        <Divider />
        <FlowField withFlow={withFlow} withResult={withResult} />
        {invalidType && (
          <p className="signature-warning" role="alert">Устаревшие типы отмечены красным. Нажмите на кружок каждого такого порта и выберите новый тип.</p>
        )}
        {fn && (removedPort(fn.inputs, nextInputs) || removedPort(fn.outputs, nextOutputs)) && (
          <p className="signature-warning">При сохранении провода удалённых портов и портов с изменённым типом отключатся в функции и всех её вызовах.</p>
        )}
        <Divider />
        <ModalActions>
          {fn && <button className="remove-function" type="button" onClick={() => { confirming.value = true; }}>Удалить</button>}
          <button type="submit" disabled={!name.value.trim() || invalidType}>{fn ? "Сохранить" : "Создать"}</button>
        </ModalActions>
      </form>
    </Modal>
  );
}
