import { useEffect, useRef, useState } from "preact/hooks";
import Modal from "@/shared/components/ui/Modal";

const LOG_LIMIT = 500;

export default function EmulatorModal({ program, onClose }) {
  const workerRef = useRef(null);
  const logRef = useRef(null);
  const [lines, setLines] = useState([]);
  const [status, setStatus] = useState("loading");
  const [failure, setFailure] = useState("");
  const [input, setInput] = useState(null);

  function stop(nextStatus) {
    workerRef.current?.terminate();
    workerRef.current = null;
    setInput(null);
    setStatus(nextStatus);
  }

  useEffect(() => {
    let worker;
    try {
      worker = new Worker(new URL("./emulatorWorker.js", import.meta.url), { type: "module" });
    } catch (error) {
      setFailure(error?.message || String(error));
      setStatus("failed");
      return;
    }
    workerRef.current = worker;
    worker.onmessage = ({ data }) => {
      if (workerRef.current !== worker) return;
      if (data.lines?.length) {
        setLines((previous) => [...previous, ...data.lines].slice(-LOG_LIMIT));
      }
      if (data.status === "running") setStatus("running");
      if (data.input) setInput(data.input);
      if (data.status === "failed") setFailure(data.error);
      if (data.status === "finished" || data.status === "failed") stop(data.status);
    };
    worker.onerror = (event) => {
      if (workerRef.current !== worker) return;
      setFailure(event.message || "Не удалось запустить Worker эмулятора");
      stop("failed");
    };
    const moduleUrl = new URL(`${import.meta.env.BASE_URL}nerpa-vm/nerpa_web.mjs`, window.location.origin);
    worker.postMessage({ program, moduleUrl: moduleUrl.href });

    return () => {
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [program]);

  useEffect(() => {
    const log = logRef.current;
    log.scrollTop = log.scrollHeight;
  }, [lines]);

  const active = status === "loading" || status === "running";

  function submitInput(event) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get("pinValue"));
    workerRef.current?.postMessage({ type: "input", value });
    setInput(null);
  }

  return (
    <Modal title="Эмулятор" onClose={onClose}>
      <div className="program-preview">
        <pre className="code emulator-log" ref={logRef} tabIndex={0} aria-label="Журнал эмулятора">
          {lines.join("\n")}
        </pre>
        <div role="status">
          {status === "loading" && "Загрузка эмулятора…"}
          {status === "running" && (input ? "Ожидание значения" : "Программа выполняется")}
          {status === "finished" && "Программа завершена"}
          {status === "reset" && "Программа остановлена"}
        </div>
        {status === "failed" && <div role="alert">{failure || "Не удалось выполнить программу"}</div>}
        {input && (
          <form className="program-actions emulator-input" onSubmit={submitInput}>
            <label>
              {input.analog ? "Аналоговый вход" : "Цифровой вход"} GPIO {input.pin}
              <input
                name="pinValue"
                type="number"
                min="0"
                max="1"
                step={input.analog ? "any" : "1"}
                defaultValue={input.value}
                required
              />
            </label>
            <button type="submit">Продолжить</button>
          </form>
        )}
        <div className="program-actions">
          <button type="button" disabled={!active} onClick={() => stop("reset")}>Reset</button>
        </div>
      </div>
    </Modal>
  );
}
