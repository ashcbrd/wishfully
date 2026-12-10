"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type FocusEvent,
} from "react";

export function useNavigationDisclosure(mobileOnly = false) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 861px)");
    const resize = () => {
      if (mobileOnly && desktop.matches) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    desktop.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      desktop.removeEventListener("change", resize);
    };
  }, [open, mobileOnly]);
  return {
    open,
    setOpen,
    root,
    button,
    id,
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
        button.current?.focus();
      }
    },
    onBlur(event: FocusEvent<HTMLDivElement>) {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    },
  };
}
