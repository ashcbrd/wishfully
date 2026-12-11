"use client";

import { useEffect, useId, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { normalizeProductLink } from "@/domain/product-link";
import { textLengthError } from "@/domain/text-limits";

/** Uses browser constraint checks, with our own feedback and focus treatment. */
export function FormSurface({
  children,
  onSubmit,
  onInput,
  ...props
}: ComponentProps<"form">) {
  const id = useId();
  const [error, setError] = useState<{
    message: string;
    label: string;
    input: HTMLInputElement | HTMLTextAreaElement;
    target: HTMLElement;
    container: HTMLElement;
  } | null>(null);
  useEffect(() => {
    if (!error) return;
    const described = error.target.getAttribute("aria-describedby");
    const invalid = error.target.getAttribute("aria-invalid");
    const label = error.target.getAttribute("aria-label");
    error.target.setAttribute("aria-invalid", "true");
    // Keep the field's accessible name stable when its inline message enters the label.
    error.target.setAttribute("aria-label", label ?? error.label);
    error.target.setAttribute(
      "aria-describedby",
      [described, id].filter(Boolean).join(" "),
    );
    // An optional section can be collapsed after entering an invalid value.
    // Reveal it before focusing so errors never point at an invisible control.
    let ancestor = error.target.parentElement;
    while (ancestor) {
      if (ancestor instanceof HTMLDetailsElement)
        ancestor.setAttribute("open", "");
      ancestor = ancestor.parentElement;
    }
    error.target.focus({ preventScroll: true });
    error.container.scrollIntoView({ block: "center", behavior: "instant" });
    return () => {
      for (const [name, value] of [
        ["aria-describedby", described],
        ["aria-invalid", invalid],
        ["aria-label", label],
      ]) {
        if (name === "aria-invalid" && error.input.dataset.textLimit) {
          if (
            textLengthError(
              error.input.value,
              Number(error.input.dataset.textLimit),
            )
          )
            error.target.setAttribute(name, "true");
          else error.target.removeAttribute(name);
          continue;
        }
        if (value === null) error.target.removeAttribute(name!);
        else error.target.setAttribute(name!, value!);
      }
    };
  }, [error, id]);
  return (
    <form
      {...props}
      noValidate
      onInvalidCapture={(event) => event.preventDefault()}
      onInput={(event) => {
        if (
          error &&
          (event.target === error.input ||
            error.container.contains(event.target as Node))
        )
          setError(null);
        onInput?.(event);
      }}
      onSubmit={(event) => {
        normalizeFields();
        function normalizeFields() {
          // Normalize before constraint checks, including submissions with Enter.
          for (const element of Array.from(event.currentTarget.elements)) {
            if (
              element instanceof HTMLInputElement &&
              element.hasAttribute("data-product-link") &&
              !element.disabled &&
              !element.readOnly
            )
              element.value = normalizeProductLink(element.value);
            if (
              (element instanceof HTMLInputElement ||
                element instanceof HTMLTextAreaElement) &&
              element.dataset.textLimit &&
              !element.disabled &&
              !element.readOnly
            )
              element.setCustomValidity(
                textLengthError(
                  element.value,
                  Number(element.dataset.textLimit),
                  element.required,
                ),
              );
          }
        }
        const invalid = Array.from(event.currentTarget.elements).find(
          (element): element is HTMLInputElement | HTMLTextAreaElement =>
            (element instanceof HTMLInputElement ||
              element instanceof HTMLTextAreaElement) &&
            !element.checkValidity(),
        );
        if (invalid) {
          event.preventDefault();
          const labelNode = invalid.labels?.[0]?.cloneNode(true) as
            HTMLElement | undefined;
          labelNode
            ?.querySelectorAll("[role='alert']")
            .forEach((node) => node.remove());
          const label =
            invalid.dataset.fieldLabel ||
            labelNode?.textContent?.trim() ||
            "This field";
          const message = invalid.validity.customError
            ? invalid.validationMessage
            : invalid.validity.valueMissing
              ? "is required."
              : invalid.validity.typeMismatch
                ? "needs a valid " +
                  (invalid.getAttribute("type") === "email"
                    ? "email address."
                    : "web address.")
                : invalid.validity.rangeUnderflow
                  ? `must be at least ${invalid.getAttribute("min")}.`
                  : invalid.validity.rangeOverflow
                    ? `must be no more than ${invalid.getAttribute("max")}.`
                    : "needs a valid value.";
          const target =
            (invalid.dataset.validationTarget
              ? document.getElementById(invalid.dataset.validationTarget)
              : invalid) ?? invalid;
          const container =
            invalid.closest<HTMLElement>("label, .wf-field") ??
            invalid.parentElement!;
          setError({
            message: `${label} ${message}`,
            label,
            input: invalid,
            target,
            container,
          });
          return;
        }
        setError(null);
        onSubmit?.(event);
      }}
    >
      {children}
      {error &&
        createPortal(
          <span id={id} className="wf-error field-error" role="alert">
            {error.message}
          </span>,
          error.container,
        )}
    </form>
  );
}
