"use client";
import { useActionState, useRef, useEffect, useContext } from "react";
import { useRouter, unstable_isUnrecognizedActionError } from "next/navigation";
import { FormSurface } from "@/components/controls/form-surface";
import { useFormDraft } from "@/components/controls/form-draft";
import { FormSuccessContext } from "@/components/controls/form-success";
export type Result = {
  error?: string;
  success?: string;
  link?: string;
  focus?: string;
  reload?: boolean;
  /** A partial save needs its recovery feedback to stay visible. */
  keepOpen?: boolean;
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
  focusOnSuccess = false,
  completed = false,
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
  focusOnSuccess?: boolean;
  /** Keep feedback mounted when a completed workflow removes its controls. */
  completed?: boolean;
}) {
  const router = useRouter();
  const onSuccess = useContext(FormSuccessContext);
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const successFeedback = useRef<HTMLParagraphElement>(null);
  const submitted = useRef<FormData | null>(null);
  const disabledValues = useRef(new Map<HTMLInputElement, string>());
  const clearDraft = useFormDraft(form, draft);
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
      let result: Result;
      try {
        result = await action(previous, data);
      } catch (error) {
        if (!unstable_isUnrecognizedActionError(error)) throw error;
        // Never retry a mutation automatically after a deployment changes its action.
        return {
          error:
            "Wishfully was updated while this page was open. Reload the page, then try your change again.",
          reload: true,
        };
      }
      // Clear before navigation or revalidation can replace the form's fields.
      if (result.success || (navigateOnSuccess && result.link)) clearDraft();
      return result;
    },
    {},
  );
  useEffect(() => {
    if (state.success && !state.error && !state.keepOpen) onSuccess?.();
  }, [state, onSuccess]);
  useEffect(() => {
    if (!focusOnSuccess || !state.success) return;
    const frame = requestAnimationFrame(() => {
      const target = state.focus
        ? document.getElementById(state.focus)
        : successFeedback.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [state, focusOnSuccess]);
  useEffect(() => {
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
  }, [state, navigateOnSuccess, router]);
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
      hidden={completed && !state.error && !state.success}
      onReset={(event) => {
        if (!resetValues) event.preventDefault();
      }}
    >
      {!completed && (
        <>
          {children}
          {renderSubmitButton()}
        </>
      )}
      {state.error && renderError()}
      {state.reload && (
        <button
          type="button"
          className="secondary"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      )}
      {state.success && (
        <p ref={successFeedback} tabIndex={-1} role="status">
          {state.success}
        </p>
      )}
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

  function renderError() {
    return (
      <p ref={feedback} tabIndex={-1} className="wf-error" role="alert">
        {state.error}
      </p>
    );
  }

  function renderSubmitButton() {
    return (
      <button
        className={variant === "primary" ? undefined : variant}
        disabled={pending || disabled}
      >
        {pending ? "Please wait…" : label}
      </button>
    );
  }
}
