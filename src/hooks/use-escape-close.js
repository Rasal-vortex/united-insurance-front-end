import { useEffect, useRef } from "react";

const activeLayers = new Set();
let nextOrder = 0;

export function useEscapeClose(onClose, { open, priority = 50, canClose = true }) {
  const closeRef = useRef(onClose);
  const canCloseRef = useRef(canClose);
  closeRef.current = onClose;
  canCloseRef.current = canClose;

  useEffect(() => {
    if (!open) return undefined;
    const layer = { priority, order: ++nextOrder };
    activeLayers.add(layer);

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      const topLayer = [...activeLayers].reduce((top, current) =>
        !top || current.priority > top.priority ||
        (current.priority === top.priority && current.order > top.order)
          ? current
          : top,
      null);
      if (topLayer !== layer) return;
      event.preventDefault();
      event.stopPropagation();
      if (canCloseRef.current) closeRef.current?.();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      activeLayers.delete(layer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, priority]);
}
