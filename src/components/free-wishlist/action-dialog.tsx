"use client";
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
  type ComponentProps,
  type RefObject,
} from "react";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { Icon } from "@/components/icons/icon";
import { FormSuccessContext } from "@/components/controls/form-success";

/** A direct action with an explicit modal, rather than nested disclosure controls. */
export function WishlistActionDialog({
  label,
  title,
  children,
  danger = false,
  icon,
  tooltip = label,
  closeOnSuccess = false,
  returnFocusRef,
}: {
  label: string;
  title: string;
  children: ReactNode;
  danger?: boolean;
  icon?: ComponentProps<typeof Icon>["name"];
  tooltip?: string | null;
  closeOnSuccess?: boolean;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const finish = useCallback(() => setOpen(false), []);
  useEffect(() => {
    // The modal must unmount before its trigger can receive focus again.
    if (wasOpen.current && !open)
      (returnFocusRef?.current ?? trigger.current)?.focus();
    wasOpen.current = open;
  }, [open, returnFocusRef]);
  return (
    <>
      <button
        type="button"
        className={[
          danger ? "danger" : "secondary",
          icon ? "wishlist-icon-action" : "",
        ].join(" ")}
        aria-label={icon ? label : undefined}
        data-tooltip={icon ? (tooltip ?? undefined) : undefined}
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
            <FormSuccessContext value={closeOnSuccess ? finish : null}>
              {children}
            </FormSuccessContext>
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
