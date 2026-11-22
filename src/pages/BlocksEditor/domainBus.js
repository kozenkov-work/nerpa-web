const guards = [];
const listeners = [];
let phase = null;

export function inCommand() {
  return phase === "apply";
}

export function guard(fn) {
  guards.push(fn);
  return () => {
    const index = guards.indexOf(fn);
    if (index !== -1) guards.splice(index, 1);
  };
}

export function listen(fn) {
  listeners.push(fn);
  return () => {
    const index = listeners.indexOf(fn);
    if (index !== -1) listeners.splice(index, 1);
  };
}

export function dispatch(command, run) {
  if (phase) throw new Error("Вложенная команда");

  phase = "guard";
  try {
    for (const check of guards.slice()) {
      const verdict = check(command);
      if (verdict && typeof verdict.then === "function") {
        throw new Error("Проверка команды должна быть синхронной");
      }
      if (verdict === false || verdict?.ok === false) {
        return { ok: false, reason: verdict?.reason };
      }
    }

    phase = "apply";
    const fact = run();
    if (!fact) return { ok: false };

    phase = "notify";
    for (const listener of listeners.slice()) listener(fact);
    return { ok: true, fact };
  } finally {
    phase = null;
  }
}

if (typeof window !== "undefined") {
  window.domainBus = { guard, listen, dispatch, inCommand };
}
