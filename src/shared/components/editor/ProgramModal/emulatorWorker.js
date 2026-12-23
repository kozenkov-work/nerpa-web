const STEPS_PER_BATCH = 512;
const BATCH_DELAY_MS = 16;

let resolveInput;

self.onmessage = async ({ data }) => {
  if (data.type === "input") {
    resolveInput?.(data.value);
    resolveInput = null;
    return;
  }
  const { program, moduleUrl } = data;
  const lines = [];
  const lastWrites = new Map();

  function publish(status, error) {
    if (!status && !lines.length) return;
    self.postMessage({ status, error, lines: lines.splice(0) });
  }

  try {
    const { default: createNerpa } = await import(/* @vite-ignore */ moduleUrl);
    const vm = await createNerpa({
      print(line) {
        const write = /^(Цифровая|Аналоговая) запись в GPIO (0|[1-9]\d*) → (0|[1-9]\d*)$/.exec(line);
        if (write) {
          const [, kind, pin, value] = write;
          if (Number(value) <= (kind === "Цифровая" ? 1 : 4095)) {
            const key = `${kind}:${pin}`;
            if (lastWrites.get(key) === value) return;
            lastWrites.set(key, value);
          }
        }
        lines.push(line);
      },
      nerpaReadInput: (pin, analog, value) => new Promise((resolve) => {
        resolveInput = resolve;
        self.postMessage({ input: { pin, analog, value }, lines: lines.splice(0) });
      }),
    });
    const lastError = () => vm.ccall("nerpa_last_error", "string", [], []);
    const loaded = vm.ccall("nerpa_load_program", "number", ["string"], [program]);
    if (loaded !== 1) {
      publish("failed", lastError() || "VM не смогла загрузить программу");
      return;
    }
    publish("running");

    async function runBatch() {
      try {
        for (let step = 0; step < STEPS_PER_BATCH; step++) {
          const status = await vm.ccall("nerpa_step", "number", [], [], { async: true });
          if (status !== 1) {
            if (status === 0) publish("finished");
            else publish("failed", lastError() || "VM не смогла выполнить инструкцию");
            return;
          }
        }
        publish();
        setTimeout(runBatch, BATCH_DELAY_MS);
      } catch (error) {
        publish("failed", error?.message || String(error));
      }
    }

    runBatch();
  } catch (error) {
    publish("failed", error?.message || String(error));
  }
};
