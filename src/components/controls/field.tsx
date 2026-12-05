"use client";

import { useEffect, useId, useRef, useState } from "react";

export type FieldProps = {
  name?: string;
  label: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
};

/** Synchronizes custom UI with FormData, form reset and restored browser drafts. */
export function useField(props: FieldProps, fallback = "") {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [internal, setInternal] = useState(props.defaultValue ?? fallback);
  const value = props.value ?? internal;
  const initial = props.defaultValue ?? fallback;
  useEffect(() => {
    const element = input.current;
    const form = element?.form;
    const restore = (event: Event) => {
      if (
        element &&
        event.target instanceof Node &&
        event.target.contains(element)
      )
        setInternal(element.value);
    };
    const reset = () => setInternal(initial);
    window.addEventListener("wishfully:restore", restore);
    form?.addEventListener("reset", reset);
    return () => {
      window.removeEventListener("wishfully:restore", restore);
      form?.removeEventListener("reset", reset);
    };
  }, [initial]);
  function change(next: string) {
    setInternal(next);
    props.onValueChange?.(next);
    if (input.current) {
      input.current.value = next;
      input.current.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  const proxy = (
    <input
      ref={input}
      className="wf-proxy"
      name={props.name}
      value={value}
      onChange={(event) => change(event.target.value)}
      required={props.required}
      disabled={props.disabled}
      tabIndex={-1}
      aria-hidden="true"
      data-field-label={props.label}
      data-validation-target={id}
      autoComplete="off"
    />
  );
  return { id, value, change, proxy };
}
