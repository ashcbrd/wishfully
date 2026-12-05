"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEventHandler,
} from "react";
import { Icon } from "../icons/icon";

export function FileField({
  label,
  name,
  accept,
  required,
  disabled,
  onChange,
}: {
  label: string;
  name?: string;
  accept?: string;
  required?: boolean;
  disabled?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [filename, setFilename] = useState("");
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setFilename("");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  return (
    <span className="wf-control wf-file">
      <input
        ref={input}
        className="wf-proxy"
        type="file"
        name={name}
        accept={accept}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        data-field-label={label}
        data-validation-target={id}
        onChange={(event) => {
          setFilename(event.target.files?.[0]?.name ?? "");
          onChange?.(event);
        }}
      />
      <button
        type="button"
        id={id}
        className="wf-file-button"
        disabled={disabled}
        aria-label={label}
        onClick={() => input.current?.click()}
      >
        <Icon name="plus" />
        {filename ? "Change image" : "Choose an image"}
      </button>
      <span className="wf-filename" role="status" title={filename}>
        {filename || "No image selected"}
      </span>
    </span>
  );
}
