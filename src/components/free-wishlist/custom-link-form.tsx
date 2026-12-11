"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Form, type Result } from "@/app/forms";
import { FormSurface } from "@/components/controls/form-surface";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { wishlistLinkInput } from "@/domain/wishlist-link";
import styles from "./custom-link.module.css";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function CustomLinkForm({
  host,
  action,
}: {
  host: string;
  action: (state: Result, data: FormData) => Promise<Result>;
}) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [choice, setChoice] = useState<string | null>(null);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setChoice(null);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  return (
    <>
      <FormSurface
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const parsed = wishlistLinkInput.safeParse(
            new FormData(event.currentTarget).get("custom_slug"),
          );
          if (!parsed.success) {
            setError(
              "Use 3 to 30 letters, numbers or single hyphens, starting with a letter. Choose a name other than a Wishfully page name.",
            );
            return;
          }
          setError("");
          setChoice(parsed.data);
        }}
      >
        <label htmlFor="custom-wishlist-link">Your link name</label>
        <div className={styles.input}>
          <span aria-hidden="true">{host}/</span>
          <input
            id="custom-wishlist-link"
            name="custom_slug"
            disabled={!ready}
            required
            minLength={3}
            maxLength={30}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="custom-link-help custom-link-stability"
            placeholder="your-name"
            onChange={() => setError("")}
          />
        </div>
        <p id="custom-link-help" className="subtle">
          3 to 30 letters, numbers or single hyphens. Start with a letter.
        </p>
        <p id="custom-link-stability" className="subtle">
          You can choose this link only once. It can’t be changed later.
        </p>
        {error && <p role="alert">{error}</p>}
        <button ref={trigger} type="submit" disabled={!ready}>
          Save custom link
        </button>
      </FormSurface>
      {choice && (
        <PickerDialog
          title="Keep this custom link?"
          className="wishlist-action-dialog wishlist-confirm-dialog"
          onClose={close}
        >
          <div className="app-shell wishlist-dialog-content">
            <p className={styles.saved}>
              {host}/{choice}
            </p>
            <p>
              You can choose this link only once. It can’t be changed later,
              even if you change your display name.
            </p>
            <p className="subtle">
              It expires with the wishlist and won’t be given to someone else.
            </p>
            <Form action={action} label="Confirm link" focusOnSuccess>
              <input type="hidden" name="custom_slug" value={choice} />
            </Form>
            <button
              type="button"
              className="secondary wishlist-dialog-cancel"
              data-initial-focus
              onClick={close}
            >
              Go back
            </button>
          </div>
        </PickerDialog>
      )}
    </>
  );
}
