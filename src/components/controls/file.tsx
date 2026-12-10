"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEventHandler,
} from "react";
import { Icon } from "../icons/icon";
import { photoSize } from "./prepare-photo";
import { PhotoCropDialog } from "./photo-crop-dialog";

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
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [filename, setFilename] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState("");
  const previewUrl = useRef("");
  const accepted = useRef<{ original: File; prepared: File } | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !pending) trigger.current?.focus();
    wasOpen.current = Boolean(pending);
  }, [pending]);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => {
      input.current?.setCustomValidity("");
      accepted.current = null;
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = "";
      setPending(null);
      setPreview("");
      setFilename("");
      setMessage("");
      onReadyChange?.(false);
    };
    form?.addEventListener("reset", reset);
    return () => {
      URL.revokeObjectURL(previewUrl.current);
      form?.removeEventListener("reset", reset);
    };
  }, [onReadyChange]);
  function setFile(file: File | null) {
    if (!input.current) return;
    const selection = new DataTransfer();
    if (file) selection.items.add(file);
    input.current.files = selection.files;
    input.current.setCustomValidity("");
    onReadyChange?.(Boolean(file));
  }
  function startCrop(file: File) {
    if (!input.current) return;
    // An original must never submit while the crop is being chosen or encoded.
    input.current.value = "";
    input.current.setCustomValidity(
      "Choose your photo crop or cancel before saving.",
    );
    onReadyChange?.(false);
    setPending(file);
  }
  return (
    <span className="wf-control wf-file" data-photo-preview={Boolean(preview)}>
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
          const file = event.currentTarget.files?.[0];
          // A cancelled OS chooser leaves the existing selection intact.
          if (!file) {
            setFile(accepted.current?.prepared ?? null);
            return;
          }
          onChange?.(event);
          if (compressPhoto) startCrop(file);
          else {
            setFilename(file.name);
            setMessage("");
            event.currentTarget.setCustomValidity("");
            onReadyChange?.(true);
          }
        }}
      />
      {preview && (
        <img
          className="wf-file-preview"
          src={preview}
          width={160}
          height={160}
          alt="Selected gift photo preview"
        />
      )}
      <span className="wf-file-selection">
        <button
          ref={trigger}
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
          {message && <span className="wf-file-message">{message}</span>}
        </span>
        {preview && (
          <button
            type="button"
            className="secondary"
            disabled={disabled}
            onClick={() => {
              if (accepted.current) startCrop(accepted.current.original);
            }}
          >
            Adjust crop
          </button>
        )}
        {!required && filename && (
          <button
            type="button"
            className="secondary"
            disabled={disabled}
            onClick={() => {
              setFile(null);
              accepted.current = null;
              URL.revokeObjectURL(previewUrl.current);
              previewUrl.current = "";
              setPreview("");
              setFilename("");
              setMessage("");
            }}
          >
            Remove selected image
          </button>
        )}
      </span>
      {pending && (
        <PhotoCropDialog
          key={pending.name + pending.lastModified}
          file={pending}
          onClose={() => {
            setPending(null);
            setFile(accepted.current?.prepared ?? null);
          }}
          onSave={(prepared) => {
            setFile(prepared);
            accepted.current = { original: pending, prepared };
            URL.revokeObjectURL(previewUrl.current);
            previewUrl.current = URL.createObjectURL(prepared);
            setPreview(previewUrl.current);
            setFilename(prepared.name);
            setMessage(`${photoSize(prepared.size)}. Ready to save.`);
            setPending(null);
          }}
        />
      )}
    </span>
  );
}
