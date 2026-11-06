import { useEffect, useRef, type RefObject } from "react";

/**
 * Shared behaviour for pop-up panels (Drawer and Modal): close on Escape, and move keyboard focus
 * into the panel ONCE, when it opens.
 *
 * `onClose` is read through a ref on purpose. A form inside the panel re-renders on every keystroke and
 * hands the panel a brand-new `onClose` function each time. If that function were a dependency of the
 * effect below, the effect would re-run after every letter typed and pull focus away from the input.
 */
export function useDialog(isOpen: boolean, onClose: () => void, panelRef: RefObject<HTMLElement | null>): void {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);

    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      // only move focus if it is not already inside the panel (for example in a field being typed in)
      if (panel && !panel.contains(document.activeElement)) panel.focus();
    });

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      cancelAnimationFrame(frame);
    };
  }, [isOpen, panelRef]);
}
