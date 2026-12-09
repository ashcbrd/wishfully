"use client";

import {
  useEffect,
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { textLength, textLengthError } from "@/domain/text-limits";

type TextControl = HTMLInputElement | HTMLTextAreaElement;
type Props = {
  label: ReactNode;
  maxLength: number;
  fieldClassName?: string;
} & (
  | ({ multiline: true } & Omit<ComponentProps<"textarea">, "ref">)
  | ({ multiline?: false } & Omit<ComponentProps<"input">, "ref">)
);

/** Keeps overlong pasted text editable; custom form feedback blocks submission. */
export function TextField({
  label,
  maxLength,
  fieldClassName,
  multiline,
  ...props
}: Props) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const counterId = id + "-count";
  const control = useRef<TextControl | null>(null);
  const [length, setLength] = useState(
    textLength(String(props.value ?? props.defaultValue ?? "")),
  );
  const over = length > maxLength;
  const update = useCallback(
    (field: TextControl) => {
      setLength(textLength(field.value));
      field.setCustomValidity(
        textLengthError(field.value, maxLength, props.required),
      );
    },
    [maxLength, props.required],
  );
  useEffect(() => {
    const field = control.current!;
    const form = field.form;
    let frame = 0;
    const restored = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => update(field));
    };
    update(field);
    form?.addEventListener("reset", restored);
    form?.addEventListener("wishfully:restore", restored);
    return () => {
      cancelAnimationFrame(frame);
      form?.removeEventListener("reset", restored);
      form?.removeEventListener("wishfully:restore", restored);
    };
  }, [update, props.value, props.defaultValue]);
  const common = {
    id,
    "data-text-limit": maxLength,
    "aria-describedby": [props["aria-describedby"], counterId]
      .filter(Boolean)
      .join(" "),
    "aria-invalid": over || props["aria-invalid"] || undefined,
    ref: (element: TextControl | null) => {
      control.current = element;
    },
  } as const;
  return (
    <div
      className={["wf-field wf-text-field", fieldClassName]
        .filter(Boolean)
        .join(" ")}
      hidden={props.hidden}
    >
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          {...(props as ComponentProps<"textarea">)}
          {...common}
          onInput={(event) => {
            update(event.currentTarget);
            (props as ComponentProps<"textarea">).onInput?.(event);
          }}
        />
      ) : (
        <input
          {...(props as ComponentProps<"input">)}
          {...common}
          onInput={(event) => {
            update(event.currentTarget);
            (props as ComponentProps<"input">).onInput?.(event);
          }}
        />
      )}
      <span
        id={counterId}
        className="wf-text-count"
        data-over={over}
        aria-live={over ? "polite" : "off"}
      >
        {over
          ? `Remove ${length - maxLength} ${length - maxLength === 1 ? "character" : "characters"}. `
          : ""}
        <span>
          {length.toLocaleString("en-US")} / {maxLength.toLocaleString("en-US")}{" "}
          characters
        </span>
      </span>
    </div>
  );
}
