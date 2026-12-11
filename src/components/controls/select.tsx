"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../icons/icon";
import { useField, type FieldProps } from "./field";

type Option = { value: string; label: string; disabled?: boolean };

export function Select(props: FieldProps & { options: readonly Option[] }) {
  const { options, label, disabled, required } = props;
  const { id, value, change, proxy } = useField(
    props,
    options.find((o) => !o.disabled)?.value,
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  function openList() {
    setPortal(trigger.current?.closest("dialog") ?? document.body);
    setOpen(true);
  }
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({
    left: 0,
    top: 0,
    width: 0,
    maxHeight: 280,
  });
  const typed = useRef({ text: "", time: 0 });
  const selected = options.findIndex((option) => option.value === value);
  const listId = `${id}-options`;
  function show() {
    if (!options.some((option) => !option.disabled)) return;
    setActive(
      selected >= 0 && !options[selected].disabled
        ? selected
        : Math.max(
            0,
            options.findIndex((option) => !option.disabled),
          ),
    );
    openList();
  }
  function commit(index: number) {
    const option = options[index];
    if (option && !option.disabled) change(option.value);
    setOpen(false);
  }
  function move(direction: number) {
    for (let n = 1; n <= options.length; n++) {
      const index = (active + direction * n + options.length) % options.length;
      if (!options[index].disabled) {
        setActive(index);
        break;
      }
    }
  }
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const viewport = window.visualViewport;
      const height = viewport?.height ?? innerHeight;
      const width = Math.min(Math.max(rect.width, 200), innerWidth - 24);
      const below = height - rect.bottom - 12;
      const above = rect.top - 12;
      const maxHeight = Math.max(80, Math.min(280, Math.max(below, above)));
      const actualHeight = Math.min(
        popup.current?.scrollHeight ?? maxHeight,
        maxHeight,
      );
      setPosition({
        left: Math.max(12, Math.min(rect.left, innerWidth - width - 12)),
        top:
          below >= actualHeight
            ? rect.bottom + 6
            : Math.max(12, rect.top - actualHeight - 6),
        width,
        maxHeight,
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const observer = new ResizeObserver(place);
    if (trigger.current) observer.observe(trigger.current);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      observer.disconnect();
    };
  }, [open, options.length]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !trigger.current?.contains(event.target) &&
        !popup.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (open)
      popup.current
        ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  return (
    <span className="wf-control">
      {proxy}
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        className="wf-trigger"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-required={required}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (!options.some((option) => !option.disabled)) return;
          if (event.key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            return;
          }
          if (event.key === "Tab") {
            if (open) commit(active);
            return;
          }
          if (
            ["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(
              event.key,
            )
          ) {
            event.preventDefault();
            if (event.key === "Home" || event.key === "End") {
              openList();
              const indices = options
                .map((option, index) => (option.disabled ? -1 : index))
                .filter((index) => index >= 0);
              setActive(
                event.key === "Home"
                  ? (indices[0] ?? 0)
                  : (indices.at(-1) ?? 0),
              );
            } else if (!open) show();
            else if (event.key === "ArrowDown" || event.key === "ArrowUp")
              move(event.key === "ArrowDown" ? 1 : -1);
            else commit(active);
          } else if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            event.preventDefault();
            matchTypedOption();
            function matchTypedOption() {
              const now = Date.now();
              const previous =
                now - typed.current.time < 700 ? typed.current.text : "";
              const text = previous + event.key.toLowerCase();
              typed.current = { text, time: now };
              const query = [...text].every((char) => char === text[0])
                ? text[0]
                : text;
              const start = open ? active : selected;
              for (let n = 1; n <= options.length; n++) {
                const index = (start + n + options.length) % options.length;
                if (
                  !options[index].disabled &&
                  options[index].label.toLowerCase().startsWith(query)
                ) {
                  setActive(index);
                  openList();
                  break;
                }
              }
            }
          }
        }}
      >
        <span>
          {options[selected]?.label ??
            (options.length ? "Choose an option" : "No options available")}
        </span>
        <Icon name="chevron" />
      </button>
      {open &&
        portal &&
        createPortal(
          <div
            ref={popup}
            id={listId}
            role="listbox"
            aria-label={label}
            className="wf-popup wf-options"
            style={position}
            onPointerDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === selected}
                aria-disabled={option.disabled || undefined}
                data-index={index}
                data-active={index === active}
                className="wf-option"
                onPointerMove={() => !option.disabled && setActive(index)}
                onClick={(event) => {
                  event.preventDefault();
                  if (!option.disabled) {
                    commit(index);
                    trigger.current?.focus();
                  }
                }}
              >
                <span>{option.label}</span>
                {index === selected && <Icon name="check" />}
              </div>
            ))}
          </div>,
          portal,
        )}
    </span>
  );
}
