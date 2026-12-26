import { useEffect, useRef, useState } from "react";
import { type MediaTask, messageFor } from "./mediaBrowser";

export function useMediaTask() {
  const running = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [canCancel, setCanCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => () => running.current?.abort(), []);

  function cancel() {
    running.current?.abort();
    setCancelling(true);
  }

  async function run(task: (context: MediaTask) => unknown, cancelledMessage?: string) {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    setBusyText("正在处理…");
    setCanCancel(Boolean(cancelledMessage));
    setCancelling(false);
    setError("");
    setMessage("");
    try {
      await task({ signal: controller.signal, report: setBusyText });
    } catch (failure) {
      if (!controller.signal.aborted) setError(messageFor(failure));
    } finally {
      if (controller.signal.aborted && cancelledMessage) setMessage(cancelledMessage);
      running.current = null;
      setBusy(false);
    }
  }

  return { busy, busyText, cancel: canCancel ? cancel : undefined, cancelling, error, message, setError, setMessage, run };
}
