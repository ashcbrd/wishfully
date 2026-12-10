"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from "react";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { Icon } from "@/components/icons/icon";

/** A direct action with an explicit modal, rather than nested disclosure controls. */
export function WishlistActionDialog({
  label,
  title,
  children,
  danger = false,
  icon,
  tooltip = label,
}: {
  label: string;
  title: string;
  children: ReactNode;
  danger?: boolean;
  icon?: ComponentProps<typeof Icon>["name"];
  tooltip?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    // The modal must unmount before its trigger can receive focus again.
    if (wasOpen.current && !open) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return (
    <>
      <button
        type="button"
        className={[
          danger ? "danger" : "secondary",
          icon ? "wishlist-icon-action" : "",
        ].join(" ")}
        aria-label={icon ? label : undefined}
        data-tooltip={icon ? tooltip : undefined}
        ref={trigger}
        onClick={() => setOpen(true)}
      >
        {icon ? <Icon name={icon} /> : label}
      </button>
      {open && (
        <PickerDialog
          title={title}
          className={`wishlist-action-dialog ${danger ? "wishlist-confirm-dialog" : ""}`}
          onClose={() => setOpen(false)}
        >
          <div className="app-shell wishlist-dialog-content">
            {children}
            {danger && (
              <button
                type="button"
                className="secondary wishlist-dialog-cancel"
                data-initial-focus
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
            )}
          </div>
        </PickerDialog>
      )}
    </>
  );
}
