"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEventHandler,
} from "react";
import { Icon } from "../icons/icon";
import {
  PhotoPreparationError,
  photoSize,
  preparePhoto,
} from "./prepare-photo";

export function FileField({
  label,
  name,
  accept,
  required,
  disabled,
  onChange,
  compressPhoto = false,
  onReadyChange,
}: {
  label: string;
  name?: string;
  accept?: string;
  required?: boolean;
  disabled?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  compressPhoto?: boolean;
  onReadyChange?: (ready: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [filename, setFilename] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const preparation = useRef<AbortController | null>(null);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => {
      preparation.current?.abort();
      input.current?.setCustomValidity("");
      setFilename("");
      setMessage("");
      setFailed(false);
      onReadyChange?.(false);
    };
    form?.addEventListener("reset", reset);
    return () => {
      preparation.current?.abort();
      form?.removeEventListener("reset", reset);
    };
  }, [onReadyChange]);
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
        onChange={async (event) => {
          const field = event.currentTarget;
          const file = field.files?.[0];
          preparation.current?.abort();
          setFilename(file?.name ?? "");
          setMessage("");
          setFailed(false);
          field.setCustomValidity("");
          onReadyChange?.(false);
          onChange?.(event);
          if (!compressPhoto || !file) {
            onReadyChange?.(Boolean(file));
            return;
          }
          // Clear the original immediately so it cannot be submitted while
          // preparation is running, including by Enter or a fast second click.
          field.value = "";
          field.setCustomValidity(
            "Please wait for your photo to finish preparing.",
          );
          const controller = new AbortController();
          preparation.current = controller;
          setMessage("Preparing your photo…");
          try {
            const prepared = await preparePhoto(file, controller.signal);
            if (controller.signal.aborted) return;
            const selection = new DataTransfer();
            selection.items.add(prepared);
            field.files = selection.files;
            field.setCustomValidity("");
            setMessage(
              prepared.size < file.size
                ? `${photoSize(file.size)} → ${photoSize(prepared.size)}. Ready to save.`
                : `${photoSize(prepared.size)}. Ready to save.`,
            );
            onReadyChange?.(true);
          } catch (error) {
            if (controller.signal.aborted) return;
            field.value = "";
            setFailed(true);
            field.setCustomValidity(
              "Choose another image or remove this selection.",
            );
            setMessage(
              error instanceof PhotoPreparationError
                ? error.message
                : "We couldn’t prepare this photo. Choose another image and try again.",
            );
          }
        }}
      />
      <button
        type="button"
        id={id}
        className="wf-file-button"
        disabled={disabled}
        aria-label={label}
        aria-describedby={id + "-status"}
        onClick={() => input.current?.click()}
      >
        <Icon name="plus" />
        {filename ? "Change image" : "Choose an image"}
      </button>
      <span
        id={id + "-status"}
        className="wf-filename"
        role="status"
        title={filename}
      >
        {filename || "No image selected"}
        {message && (
          <span
            className={failed ? "wf-file-message wf-error" : "wf-file-message"}
          >
            {message}
          </span>
        )}
      </span>
      {!required && filename && (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            preparation.current?.abort();
            if (input.current) {
              input.current.value = "";
              input.current.setCustomValidity("");
            }
            setFilename("");
            setMessage("");
            setFailed(false);
            onReadyChange?.(false);
          }}
        >
          Remove selected image
        </button>
      )}
    </span>
  );
}
