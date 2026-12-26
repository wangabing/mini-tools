import { useState } from "react";

export function useCopy(value: string) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function copy() {
    if (!value || pending) return;
    setPending(true);
    setStatus("");
    try {
      await navigator.clipboard.writeText(value);
      setStatus("已复制");
    } catch {
      setStatus("复制失败，请手动复制");
    } finally {
      setPending(false);
    }
  }

  return { copy, status, disabled: !value || pending };
}
