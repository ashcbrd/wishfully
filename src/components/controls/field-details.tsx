"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/icons/icon";

/** Optional fields stay mounted so collapsing never discards their values. */
export function FieldDetails({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children?: ReactNode;
  defaultOpen?: boolean;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const details = root.current!;
    const form = details.closest("form");
    const reveal = () => {
      if (
        Array.from(details.querySelectorAll("input, textarea")).some(
          (field) =>
            (field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement) &&
            field.type !== "hidden" &&
            field.type !== "checkbox" &&
            Boolean(field.value),
        )
      )
        details.open = true;
    };
    reveal();
    form?.addEventListener("wishfully:restore", reveal);
    return () => form?.removeEventListener("wishfully:restore", reveal);
  }, []);
  return (
    <details
      ref={root}
      className="wf-field-details"
      open={defaultOpen || undefined}
    >
      <summary>
        {label}
        <Icon name="chevron" />
      </summary>
      <div>{children}</div>
    </details>
  );
}
