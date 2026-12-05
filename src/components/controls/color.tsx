"use client";

import { useRef, useState } from "react";
import { Icon } from "../icons/icon";
import { useField, type FieldProps } from "./field";
import { PickerDialog } from "./picker-dialog";

const colors = [
  ["Burgundy", "#702d44"],
  ["Blush", "#ed95b5"],
  ["Butter yellow", "#f8df74"],
  ["Ivory", "#fff9ee"],
  ["Charcoal", "#252126"],
  ["Sage", "#657a69"],
  ["Blue", "#57728f"],
  ["Lilac", "#a995b9"],
] as const;

export function ColorField(props: FieldProps) {
  const field = useField(props, "#702d44");
  const [draft, setDraft] = useState(field.value);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const valid = /^#[0-9a-f]{6}$/i.test(draft);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <span className="wf-control">
      {field.proxy}
      <button
        ref={trigger}
        id={field.id}
        className="wf-trigger"
        type="button"
        aria-label={`${props.label}, ${field.value}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={props.disabled}
        onClick={() => {
          setDraft(field.value);
          setOpen(true);
        }}
      >
        <span className="wf-color-value">
          <span
            className="wf-swatch"
            style={{ backgroundColor: field.value }}
          />
          {field.value.toUpperCase()}
        </span>
        <Icon name="chevron" />
      </button>
      {open && (
        <PickerDialog title="Choose accent colour" onClose={close}>
          <p className="wf-help">
            Start with a Wishfully colour or enter your own hex code.
          </p>
          <div className="wf-palette">
            {colors.map(([name, color]) => (
              <button
                type="button"
                key={color}
                data-initial-focus={color === field.value || undefined}
                aria-label={`${name}, ${color}`}
                aria-pressed={draft.toLowerCase() === color}
                onClick={() => setDraft(color)}
              >
                <span
                  className="wf-swatch"
                  style={{ backgroundColor: color }}
                />
                <span>{name}</span>
                {draft.toLowerCase() === color && <Icon name="check" />}
              </button>
            ))}
          </div>
          <label className="wf-hex">
            Hex colour
            <input
              value={draft}
              maxLength={7}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!valid}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="#702D44"
            />
          </label>
          {!valid && (
            <p className="wf-error" role="status">
              Use # followed by six letters or numbers from 0–9 and A–F.
            </p>
          )}
          <div className="wf-picker-actions">
            <button type="button" className="wf-quiet" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className="wf-primary"
              disabled={!valid}
              onClick={() => {
                field.change(draft.toLowerCase());
                close();
              }}
            >
              Apply colour
            </button>
          </div>
        </PickerDialog>
      )}
    </span>
  );
}
