"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  centeredCrop,
  clampCrop,
  squareCrop,
  type CropPosition,
} from "@/domain/photo-crop";
import { PickerDialog } from "./picker-dialog";
import {
  photoPreview,
  PhotoPreparationError,
  preparePhoto,
} from "./prepare-photo";

type Preview = { url: string; width: number; height: number };

export function PhotoCropDialog({
  file,
  onClose,
  onSave,
}: {
  file: File;
  onClose: () => void;
  onSave: (file: File) => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [position, setPosition] = useState<CropPosition>(centeredCrop);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    position: CropPosition;
  } | null>(null);
  const help = useId();
  useEffect(() => {
    const attempt = new AbortController();
    controller.current = attempt;
    let url: string | undefined;
    photoPreview(file, attempt.signal)
      .then((image) => {
        if (attempt.signal.aborted) return;
        url = URL.createObjectURL(image.blob);
        setPreview({ url, width: image.width, height: image.height });
      })
      .catch((reason: unknown) => {
        if (!attempt.signal.aborted)
          setError(
            reason instanceof PhotoPreparationError
              ? reason.message
              : "We couldn’t open this photo. Try another JPEG, PNG or WebP image.",
          );
      });
    return () => {
      attempt.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);
  const crop = preview
    ? squareCrop(preview.width, preview.height, position)
    : null;
  async function save() {
    if (!crop || !controller.current || busy) return;
    setBusy(true);
    setError("");
    const signal = controller.current.signal;
    try {
      const prepared = await preparePhoto(file, signal, crop);
      if (!signal.aborted) onSave(prepared);
    } catch (reason) {
      if (!signal.aborted) {
        setError(
          reason instanceof PhotoPreparationError
            ? reason.message
            : "We couldn’t save this crop. Please try again.",
        );
        setBusy(false);
      }
    }
  }
  return (
    <PickerDialog
      title="Crop your gift photo"
      onClose={onClose}
      className="wf-photo-crop"
    >
      <p id={help}>
        Drag to position your photo. Use the zoom buttons to frame it.
      </p>
      {preview && crop ? (
        <>
          <div
            className="wf-crop-stage"
            role="group"
            tabIndex={0}
            aria-label="Photo crop position"
            aria-describedby={help}
            aria-disabled={busy}
            onPointerDown={(event) => {
              if (busy || !event.isPrimary || event.button !== 0) return;
              event.currentTarget.focus();
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                position,
              };
            }}
            onPointerMove={(event) => {
              const start = drag.current;
              if (!start || busy || start.id !== event.pointerId) return;
              const size = event.currentTarget.getBoundingClientRect().width;
              const source = squareCrop(
                preview.width,
                preview.height,
                start.position,
              );
              const xSpace = preview.width - source.size,
                ySpace = preview.height - source.size;
              setPosition({
                ...start.position,
                x: xSpace
                  ? clampCrop(
                      start.position.x -
                        (((event.clientX - start.x) / size) * source.size) /
                          xSpace,
                    )
                  : 0.5,
                y: ySpace
                  ? clampCrop(
                      start.position.y -
                        (((event.clientY - start.y) / size) * source.size) /
                          ySpace,
                    )
                  : 0.5,
              });
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onKeyDown={(event) => {
              if (
                busy ||
                !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                  event.key,
                )
              )
                return;
              event.preventDefault();
              setPosition((current) => ({
                ...current,
                x: clampCrop(
                  current.x +
                    (event.key === "ArrowLeft"
                      ? -0.05
                      : event.key === "ArrowRight"
                        ? 0.05
                        : 0),
                ),
                y: clampCrop(
                  current.y +
                    (event.key === "ArrowUp"
                      ? -0.05
                      : event.key === "ArrowDown"
                        ? 0.05
                        : 0),
                ),
              }));
            }}
          >
            <img
              src={preview.url}
              alt="Your square crop"
              draggable={false}
              style={{
                width: `${(preview.width / crop.size) * 100}%`,
                height: `${(preview.height / crop.size) * 100}%`,
                left: `${(-crop.x / crop.size) * 100}%`,
                top: `${(-crop.y / crop.size) * 100}%`,
              }}
            />
            <span className="wf-crop-grid" aria-hidden="true" />
          </div>
          <div className="wf-crop-zoom" aria-label="Photo zoom controls">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={busy || position.zoom <= 1}
              onClick={() =>
                setPosition((p) => ({ ...p, zoom: Math.max(1, p.zoom - 0.25) }))
              }
            >
              −
            </button>
            <output aria-live="polite">
              {Math.round(position.zoom * 100)}%
            </output>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={busy || position.zoom >= 3}
              onClick={() =>
                setPosition((p) => ({ ...p, zoom: Math.min(3, p.zoom + 0.25) }))
              }
            >
              +
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setPosition(centeredCrop)}
            >
              Reset
            </button>
          </div>
          <p className="wf-crop-keyboard">
            You can also focus the photo and use the arrow keys.
          </p>
        </>
      ) : (
        !error && <p role="status">Opening your photo…</p>
      )}
      {error && (
        <p className="wf-error" role="alert">
          {error}
        </p>
      )}
      <div className="wf-picker-actions">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="wf-primary"
          disabled={!preview || busy}
          onClick={save}
        >
          {busy ? "Preparing photo…" : "Use this photo"}
        </button>
      </div>
    </PickerDialog>
  );
}
