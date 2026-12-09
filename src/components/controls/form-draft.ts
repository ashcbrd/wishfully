"use client";

import { useCallback, useEffect, type RefObject } from "react";

/** Only explicitly selected, non-sensitive fields persist in this tab. */
export function useFormDraft(
  ref: RefObject<HTMLFormElement | null>,
  draft?: { key: string; fields: string[] },
) {
  const key = draft?.key;
  const fields = JSON.stringify(draft?.fields ?? []);
  useEffect(() => {
    const form = ref.current;
    if (!key || !form) return;
    const names: string[] = JSON.parse(fields);
    const inputs = () =>
      names.flatMap((name) => {
        const element = form.elements.namedItem(name);
        return element instanceof HTMLTextAreaElement ||
          (element instanceof HTMLInputElement &&
            (["text", "url", "number"].includes(element.type) ||
              (element.type === "hidden" && element.name === "kind")))
          ? [element]
          : [];
      });
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (saved && typeof saved === "object") {
        for (const input of inputs())
          if (typeof saved[input.name] === "string")
            input.value = input.dataset.textLimit
              ? saved[input.name]
              : saved[input.name].slice(
                  0,
                  input.maxLength > 0 ? input.maxLength : 2000,
                );
        form.dispatchEvent(new Event("wishfully:restore"));
      }
    } catch {
      /* Storage may be unavailable. Editing still works. */
    }
    const save = () => {
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify(
            Object.fromEntries(
              inputs().map((input) => [input.name, input.value]),
            ),
          ),
        );
      } catch {
        /* A storage restriction must not block creation. */
      }
    };
    form.addEventListener("input", save);
    return () => form.removeEventListener("input", save);
  }, [ref, key, fields]);
  return useCallback(() => {
    if (key) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Optional storage. */
      }
    }
  }, [key]);
}
