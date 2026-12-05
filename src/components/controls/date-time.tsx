"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../icons/icon";
import { useField, type FieldProps } from "./field";
import { PickerDialog } from "./picker-dialog";
import {
  addDays,
  addMonths,
  calendarDate,
  calendarWeeks,
  dayKey,
  parseDateTime,
  philippineToday,
} from "./calendar";

const dayLabel = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "full",
  timeZone: "UTC",
});
const monthLabel = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  timeZone: "UTC",
});
const valueLabel = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function DateTimeField(props: FieldProps) {
  const field = useField(props);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const parsed = parseDateTime(field.value);
  const display = parsed
    ? new Date(
        parsed.date.getTime() + (parsed.hour * 60 + parsed.minute) * 60000,
      )
    : null;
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
        aria-label={`${props.label}${display ? `, ${valueLabel.format(display)}` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={props.disabled}
        onClick={() => setOpen(true)}
      >
        <span>
          {display ? valueLabel.format(display) : "Choose date and time"}
        </span>
        <Icon name="calendar" />
      </button>
      {open && (
        <PickerDialog title={props.label} onClose={close}>
          <CalendarPicker
            value={field.value}
            required={props.required}
            onCancel={close}
            onApply={(value) => {
              field.change(value);
              close();
            }}
          />
        </PickerDialog>
      )}
    </span>
  );
}

function CalendarPicker({
  value,
  required,
  onApply,
  onCancel,
}: {
  value: string;
  required?: boolean;
  onApply: (value: string) => void;
  onCancel: () => void;
}) {
  const initial = parseDateTime(value);
  const today = philippineToday();
  const [selected, setSelected] = useState(initial?.date ?? today);
  const [focused, setFocused] = useState(selected);
  const [month, setMonth] = useState(selected);
  const [year, setYear] = useState(String(selected.getUTCFullYear()));
  const [hour, setHour] = useState(
    String(initial?.hour ?? 12).padStart(2, "0"),
  );
  const [minute, setMinute] = useState(
    String(initial?.minute ?? 0).padStart(2, "0"),
  );
  const grid = useRef<HTMLTableElement>(null);
  const focusRequested = useRef(false);
  const clockValid =
    /^\d{1,2}$/.test(hour) &&
    Number(hour) <= 23 &&
    /^\d{1,2}$/.test(minute) &&
    Number(minute) <= 59;
  useEffect(() => {
    if (focusRequested.current) {
      grid.current
        ?.querySelector<HTMLElement>(`[data-day="${dayKey(focused)}"]`)
        ?.focus();
      focusRequested.current = false;
    }
  }, [focused]);
  function navigate(date: Date, focus = false) {
    if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return;
    focusRequested.current = focus;
    setMonth(date);
    setFocused(date);
    setYear(String(date.getUTCFullYear()));
  }
  function keydown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const offset: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -date.getUTCDay(),
      End: 6 - date.getUTCDay(),
    };
    if (event.key in offset) {
      event.preventDefault();
      navigate(addDays(date, offset[event.key]), true);
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      navigate(
        addMonths(
          date,
          (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1),
        ),
        true,
      );
    }
  }
  function applyYear() {
    const number = Number(year);
    if (/^\d{1,4}$/.test(year) && number >= 1 && number <= 9999)
      navigate(calendarDate(number, month.getUTCMonth(), 1));
    else setYear(String(month.getUTCFullYear()));
  }
  return (
    <>
      <div className="wf-month-heading">
        <button
          type="button"
          className="wf-icon-button"
          aria-label="Previous month"
          disabled={month.getUTCFullYear() === 1 && month.getUTCMonth() === 0}
          onClick={() => navigate(addMonths(month, -1))}
        >
          <Icon name="chevron" className="wf-arrow-left" />
        </button>
        <span aria-live="polite">
          {monthLabel.format(month)} {month.getUTCFullYear()}
        </span>
        <button
          type="button"
          className="wf-icon-button"
          aria-label="Next month"
          disabled={
            month.getUTCFullYear() === 9999 && month.getUTCMonth() === 11
          }
          onClick={() => navigate(addMonths(month, 1))}
        >
          <Icon name="chevron" className="wf-arrow-right" />
        </button>
      </div>
      <label className="wf-year">
        Jump to year
        <input
          aria-label="Calendar year"
          inputMode="numeric"
          maxLength={4}
          value={year}
          onChange={(event) => setYear(event.target.value)}
          onBlur={applyYear}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              applyYear();
            }
          }}
        />
      </label>
      <table
        className="wf-calendar"
        ref={grid}
        role="grid"
        aria-label={`${monthLabel.format(month)} ${month.getUTCFullYear()}`}
      >
        <thead>
          <tr>
            {weekdays.map((day) => (
              <th key={day} scope="col" abbr={day}>
                {day.slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendarWeeks(month).map((week, index) => (
            <tr key={index}>
              {week.map((date) => {
                const key = dayKey(date);
                const current = key === dayKey(focused);
                const chosen = key === dayKey(selected);
                return (
                  <td key={key} aria-selected={chosen}>
                    <button
                      type="button"
                      data-day={key}
                      data-initial-focus={current || undefined}
                      tabIndex={current ? 0 : -1}
                      aria-label={dayLabel.format(date)}
                      aria-current={key === dayKey(today) ? "date" : undefined}
                      data-selected={chosen}
                      data-outside={date.getUTCMonth() !== month.getUTCMonth()}
                      disabled={
                        date.getUTCFullYear() < 1 ||
                        date.getUTCFullYear() > 9999
                      }
                      onKeyDown={(event) => keydown(event, date)}
                      onClick={() => {
                        setSelected(date);
                        navigate(date, true);
                      }}
                    >
                      {date.getUTCDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="wf-time">
        <span>
          Philippine time <small>24-hour clock</small>
        </span>
        <label>
          Hour
          <input
            aria-label="Hour, 0 to 23"
            inputMode="numeric"
            maxLength={2}
            value={hour}
            onChange={(event) => setHour(event.target.value)}
            aria-invalid={!/^\d{1,2}$/.test(hour) || Number(hour) > 23}
          />
        </label>
        <span aria-hidden="true">:</span>
        <label>
          Minute
          <input
            aria-label="Minute, 0 to 59"
            inputMode="numeric"
            maxLength={2}
            value={minute}
            onChange={(event) => setMinute(event.target.value)}
            aria-invalid={!/^\d{1,2}$/.test(minute) || Number(minute) > 59}
          />
        </label>
      </div>
      {!clockValid && (
        <p className="wf-error" role="status">
          Enter an hour from 0 to 23 and minutes from 0 to 59.
        </p>
      )}
      <p className="wf-help">
        Use arrow keys to move between days. Page Up and Page Down change
        months.
      </p>
      <div className="wf-picker-actions">
        <button
          type="button"
          className="wf-quiet"
          onClick={() => {
            setSelected(today);
            navigate(today, true);
          }}
        >
          Today
        </button>
        {!required && (
          <button
            type="button"
            className="wf-quiet"
            onClick={() => onApply("")}
          >
            Clear
          </button>
        )}
        <button type="button" className="wf-quiet" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="wf-primary"
          disabled={!clockValid}
          onClick={() =>
            onApply(
              `${dayKey(selected)}T${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`,
            )
          }
        >
          Apply
        </button>
      </div>
    </>
  );
}
