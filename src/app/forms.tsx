"use client";
import { useActionState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FormSurface } from "@/components/controls/form-surface";
import { useFormDraft } from "@/components/controls/form-draft";
export type Result = {
  error?: string;
  success?: string;
  link?: string;
};
export function Form({
  action,
  children,
  label = "Save",
  disabled = false,
  className,
  variant = "primary",
  draft,
  navigateOnSuccess = false,
  resetValues = true,
}: {
  action: (state: Result, data: FormData) => Promise<Result>;
  children?: React.ReactNode;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  variant?: "primary" | "secondary" | "danger";
  draft?: { key: string; fields: string[] };
  navigateOnSuccess?: boolean;
  resetValues?: boolean;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const submitted = useRef<FormData | null>(null);
  const disabledValues = useRef(new Map<HTMLInputElement, string>());
  const [state, submit, pending] = useActionState(
    async (previous: Result, data: FormData) => {
      submitted.current = data;
      disabledValues.current = new Map(
        Array.from(form.current?.elements ?? []).flatMap((element) =>
          element instanceof HTMLInputElement &&
          element.disabled &&
          element.type !== "file"
            ? [[element, element.value] as const]
            : [],
        ),
      );
      return action(previous, data);
    },
    {},
  );
  const clearDraft = useFormDraft(form, draft);
  useEffect(() => {
    if (state.success || (navigateOnSuccess && state.link)) clearDraft();
    if (navigateOnSuccess && state.link) {
      router.push(state.link);
      return;
    }
    if (!state.error) return;
    const frame = requestAnimationFrame(() => {
      const target = feedback.current;
      if (!target) return;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [state, navigateOnSuccess, clearDraft, router]);
  useEffect(() => {
    if (!state.error || !submitted.current) return;
    for (const element of Array.from(form.current?.elements ?? [])) {
      if (element instanceof HTMLInputElement) {
        if (element.type === "file") continue;
        if (element.disabled && disabledValues.current.has(element)) {
          element.value = disabledValues.current.get(element)!;
          continue;
        }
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
    <FormSurface
      action={submit}
      ref={form}
      className={className}
      onReset={(event) => {
        if (!resetValues) event.preventDefault();
      }}
    >
      {children}
      <button
        className={variant === "primary" ? undefined : variant}
        disabled={pending || disabled}
      >
        {pending ? "Please wait…" : label}
      </button>
      {state.error && (
        <p ref={feedback} tabIndex={-1} className="wf-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && <p role="status">{state.success}</p>}
      {state.link && !navigateOnSuccess && (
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
