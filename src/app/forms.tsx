"use client";
import { useActionState, useRef, useEffect } from "react";
import { FormSurface } from "@/components/controls/form-surface";
export type Result = { error?: string; success?: string; link?: string };
export function Form({
  action,
  children,
  label = "Save",
  disabled = false,
  className,
}: {
  action: (state: Result, data: FormData) => Promise<Result>;
  children?: React.ReactNode;
  label?: string;
  disabled?: boolean;
  className?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const submitted = useRef<FormData | null>(null);
  const [state, submit, pending] = useActionState(
    async (previous: Result, data: FormData) => {
      submitted.current = data;
      return action(previous, data);
    },
    {},
  );
  useEffect(() => {
    if (!state.error || !submitted.current) return;
    for (const element of Array.from(form.current?.elements ?? [])) {
      if (element instanceof HTMLInputElement) {
        if (element.type === "file") continue;
        if (element.type === "checkbox" || element.type === "radio")
          element.checked = submitted.current
            .getAll(element.name)
            .includes(element.value);
        else element.value = String(submitted.current.get(element.name) ?? "");
      } else if (
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
      )
        element.value = String(submitted.current.get(element.name) ?? "");
    }
    form.current?.dispatchEvent(
      new Event("wishfully:restore", { bubbles: true }),
    );
  }, [state]);
  return (
    <FormSurface action={submit} ref={form} className={className}>
      {children}
      <button disabled={pending || disabled}>
        {pending ? "Please wait…" : label}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
      {state.link && (
        <p>
          <a href={state.link}>Open your link</a>
          {state.link.startsWith("/manage/") ||
          state.link.startsWith("/respond/") ? (
            <small> Keep this private so only you can make changes.</small>
          ) : null}
        </p>
      )}
    </FormSurface>
  );
}
