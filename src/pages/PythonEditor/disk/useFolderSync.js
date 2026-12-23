import { useEffect, useRef, useState } from "preact/hooks";
import { notify } from "@/shared/components/ui/Notification";
import { getProjectFolder, rememberProjectFolder } from "./store.js";
import { synchronizeFolder } from "./synchronize.js";

export function useFolderSync({ id, files, saveRequest, snapshot, applyFiles }) {
  const [folder, setFolder] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [status, setStatus] = useState(null);
  const link = useRef(null);
  const running = useRef(false);
  const changing = useRef(false);
  const lastError = useRef(null);
  const queued = useRef(false);
  const mounted = useRef(false);
  const current = useRef({ snapshot, applyFiles });
  current.current = { snapshot, applyFiles };

  async function synchronize() {
    if (!link.current || !mounted.current || changing.current) return;
    if (running.current) {
      queued.current = true;
      return;
    }
    const connected = link.current;
    running.current = true;
    setStatus({ kind: "working", text: "Синхронизация…" });
    try {
      if (await connected.folder.queryPermission({ mode: "readwrite" }) !== "granted") {
        setStatus({ kind: "permission", text: "Нужно разрешение на доступ к папке." });
        return;
      }
      const synchronized = await synchronizeFolder(id, connected, current,
        () => mounted.current && link.current === connected);
      if (!synchronized) return;
      lastError.current = null;
      setStatus({ kind: "ready", text: "Проект синхронизирован." });
    } catch (error) {
      if (mounted.current) {
        const text = error.message || "Синхронизация прервана.";
        setStatus({ kind: "error", text });
        if (lastError.current !== text) notify({ title: text, tone: "error" });
        lastError.current = text;
      }
    } finally {
      running.current = false;
      if (queued.current) {
        queued.current = false;
        synchronize();
      }
    }
  }

  useEffect(() => {
    mounted.current = true;
    getProjectFolder(id).then((saved) => {
      if (!mounted.current || !saved || link.current) return;
      link.current = saved;
      setFolder(saved.folder);
      synchronize();
    }).catch((error) => {
      if (mounted.current) setStatus({ kind: "error", text: error.message });
    });
    window.addEventListener("focus", synchronize);
    return () => {
      mounted.current = false;
      window.removeEventListener("focus", synchronize);
    };
  }, [id]);

  useEffect(() => {
    synchronize();
  }, [files, saveRequest]);

  async function changeFolder(select) {
    if (changing.current || running.current) return;
    changing.current = true;
    setConnecting(true);
    try {
      const chosen = select ? await window.showDirectoryPicker({ mode: "readwrite" }) : null;
      const previous = chosen && link.current && await chosen.isSameEntry(link.current.folder)
        ? link.current.previous : null;
      const connected = chosen ? { folder: chosen, previous } : null;
      await rememberProjectFolder(id, connected);
      if (!mounted.current) return;
      link.current = connected;
      setFolder(chosen);
      if (!chosen) setStatus(null);
    } catch (error) {
      if (error.name !== "AbortError") setStatus({ kind: "error", text: error.message });
    } finally {
      changing.current = false;
      setConnecting(false);
      if (select) synchronize();
    }
  }

  async function grantAccess() {
    try {
      const permission = await link.current.folder.requestPermission({ mode: "readwrite" });
      if (permission === "granted") synchronize();
    } catch (error) {
      setStatus({ kind: "error", text: error.message });
    }
  }

  return {
    folder, status, busy: connecting || status?.kind === "working", grantAccess,
    chooseFolder: () => changeFolder(true),
    disconnect: () => changeFolder(false),
  };
}
