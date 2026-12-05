"use client";

import { useState, type ComponentProps } from "react";

/** Uses browser constraint checks, with our own feedback and focus treatment. */
export function FormSurface({
  children,
  onSubmit,
  onInput,
  ...props
}: ComponentProps<"form">) {
  const [error, setError] = useState("");
  return (
    <form
      {...props}
      noValidate
      onInvalidCapture={(event) => event.preventDefault()}
      onInput={(event) => {
        setError("");
        onInput?.(event);
      }}
      onSubmit={(event) => {
        const invalid = Array.from(event.currentTarget.elements).find(
          (element): element is HTMLInputElement | HTMLTextAreaElement =>
            (element instanceof HTMLInputElement ||
              element instanceof HTMLTextAreaElement) &&
            !element.checkValidity(),
        );
        if (invalid) {
          event.preventDefault();
          const label =
            invalid.dataset.fieldLabel ||
            invalid.labels?.[0]?.textContent?.trim() ||
            "This field";
          const message = invalid.validity.valueMissing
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
          setError(`${label}: ${message}`);
          (invalid.dataset.validationTarget
            ? document.getElementById(invalid.dataset.validationTarget)
            : invalid
          )?.focus();
          return;
        }
        setError("");
        onSubmit?.(event);
      }}
    >
      {children}
      {error && (
        <p className="wf-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
