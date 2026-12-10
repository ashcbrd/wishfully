"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  wishlistCoverIds,
  type WishlistAppearanceSettings,
} from "@/domain/wishlist-appearance";
import { isFreeWishlistDesign } from "@/domain/design-access";
import { wishlistAppearanceInput } from "@/domain/free-wishlist";
import { DesignGate, type UnlockDesign } from "./design-gate";
import type { Result } from "@/app/forms";
import { Form } from "@/app/forms";
import { ThemePicker } from "@/components/controls/theme-picker";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { wishlistDesigns } from "./designs";
import {
  WishlistPresentation,
  type WishlistPresentationData,
} from "./presentation";
import { wishlistThemes, wishlistThemeStyle } from "./wishlist-theme";
import styles from "./appearance.module.css";

const layouts = [
  { id: "gallery", name: "Gallery", detail: "Room for every photo" },
  { id: "list", name: "List", detail: "Easy to browse" },
] as const;

export function WishlistAppearance({
  saved,
  action,
  published = true,
  member,
  wishlistId,
  unlock,
  ...content
}: Pick<WishlistPresentationData, "title" | "message" | "items"> & {
  saved: WishlistAppearanceSettings;
  published?: boolean;
  member: boolean;
  wishlistId: string;
  unlock: UnlockDesign;
  action: (state: Result, data: FormData) => Promise<Result>;
}) {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState(saved);
  const launcher = useRef<HTMLButtonElement>(null);
  const draftKey = "wishfully:appearance:" + wishlistId;
  const locked =
    !member &&
    !isFreeWishlistDesign(selection.cover) &&
    selection.cover !== saved.cover;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const requested = new URL(window.location.href).searchParams.get(
        "appearance",
      );
      if (!member || !wishlistCoverIds.some((id) => id === requested)) return;
      let restored = saved;
      try {
        const data = wishlistAppearanceInput.safeParse(
          JSON.parse(sessionStorage.getItem(draftKey) ?? "null"),
        );
        if (data.success) restored = data.data;
        sessionStorage.removeItem(draftKey);
      } catch {
        /* Optional draft storage may be unavailable. */
      }
      setSelection({ ...restored, cover: requested as typeof saved.cover });
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("appearance");
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search + url.hash,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [member, draftKey, saved]);
  const dirty =
    selection.theme !== saved.theme ||
    selection.cover !== saved.cover ||
    selection.layout !== saved.layout ||
    selection.show_prices !== saved.show_prices ||
    selection.show_goals !== saved.show_goals;
  return (
    <div className={styles.launcher}>
      <h3>Make it feel like you.</h3>
      <p>Choose a design and colors that feel like you.</p>
      <button
        type="button"
        className="secondary"
        ref={launcher}
        onClick={() => setOpen(true)}
      >
        Customize wishlist
      </button>
      {open && (
        <PickerDialog
          title="Customize your wishlist"
          className={styles.dialog}
          onClose={() => {
            setOpen(false);
            launcher.current?.focus();
          }}
        >
          <div className={`app-shell ${styles.workspace}`}>
            <div className={styles.controls}>
              <p>Make a few changes. See them here before you share.</p>
              <Form
                action={action}
                label="Save appearance"
                disabled={!dirty || locked}
                className={locked ? styles.lockedForm : undefined}
                resetValues={false}
              >
                <fieldset className={styles.choices}>
                  <legend>Wishlist design</legend>
                  <div
                    className={styles.options}
                    style={wishlistThemeStyle(selection.theme)}
                  >
                    {wishlistCoverIds.map((id) => {
                      const cover = { id, ...wishlistDesigns[id] };
                      return (
                        <label className={styles.option} key={cover.id}>
                          <input
                            aria-label={cover.name}
                            type="radio"
                            name="cover"
                            value={cover.id}
                            checked={selection.cover === cover.id}
                            onChange={() =>
                              setSelection({ ...selection, cover: cover.id })
                            }
                          />
                          <span
                            className={styles.coverThumb}
                            data-cover={cover.id}
                            aria-hidden="true"
                          >
                            <b>
                              A few
                              <br />
                              wishes.
                            </b>
                            <Image
                              src={cover.artwork}
                              width={100}
                              height={100}
                              alt=""
                            />
                          </span>
                          <span>{cover.name}</span>
                          {!isFreeWishlistDesign(cover.id) && (
                            <span className={styles.accountBadge}>
                              Free account
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                  <p className={styles.designNote}>
                    {wishlistDesigns[selection.cover].note}
                  </p>
                </fieldset>
                {locked && (
                  <DesignGate
                    name={wishlistDesigns[selection.cover].name}
                    intent={{ kind: "appearance", design: selection.cover }}
                    unlock={unlock}
                    beforeUnlock={() => {
                      try {
                        sessionStorage.setItem(
                          draftKey,
                          JSON.stringify(selection),
                        );
                      } catch {
                        /* Optional only. */
                      }
                    }}
                  />
                )}
                <ThemePicker
                  name="theme"
                  value={selection.theme}
                  onChange={(theme) => setSelection({ ...selection, theme })}
                />
                <fieldset className={styles.choices}>
                  <legend>Gift layout</legend>
                  <div className={styles.layouts}>
                    {layouts.map((layout) => (
                      <label className={styles.layoutOption} key={layout.id}>
                        <input
                          type="radio"
                          name="layout"
                          value={layout.id}
                          checked={selection.layout === layout.id}
                          onChange={() =>
                            setSelection({ ...selection, layout: layout.id })
                          }
                        />
                        <span
                          className={styles.layoutIcon}
                          data-layout={layout.id}
                          aria-hidden="true"
                        >
                          <i />
                          <i />
                          <i />
                        </span>
                        <span>
                          <strong>{layout.name}</strong>
                          <small>{layout.detail}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className={styles.choices}>
                  <legend>Amounts guests can see</legend>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      name="show_prices"
                      checked={selection.show_prices}
                      onChange={(event) =>
                        setSelection({
                          ...selection,
                          show_prices: event.target.checked,
                        })
                      }
                    />
                    Show estimated prices
                  </label>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      name="show_goals"
                      checked={selection.show_goals}
                      onChange={(event) =>
                        setSelection({
                          ...selection,
                          show_goals: event.target.checked,
                        })
                      }
                    />
                    Show cash-gift savings goals
                  </label>
                  <p className={styles.hint}>
                    Hidden amounts stay in your editor. Guests can still check
                    prices at the store.
                  </p>
                </fieldset>
                <p className={styles.hint}>
                  {published
                    ? "Changes appear on your public link after you save."
                    : "Your design stays private until you publish."}{" "}
                  Story designs are chosen separately.
                </p>
              </Form>
              <p className={styles.saved}>
                Saved: {wishlistDesigns[saved.cover].name} ·{" "}
                {wishlistThemes[saved.theme].name} ·{" "}
                {saved.layout === "gallery" ? "Gallery" : "List"}
              </p>
              {dirty && (
                <button
                  type="button"
                  className={`secondary ${styles.reset}`}
                  onClick={() => setSelection(saved)}
                >
                  Reset to saved
                </button>
              )}
            </div>
            <div className={styles.previewArea}>
              <p className={styles.previewLabel}>
                LIVE PREVIEW{" "}
                <span>
                  {dirty
                    ? "Unsaved changes"
                    : published
                      ? "Your public design"
                      : "Your draft design"}
                </span>
              </p>
              <div
                className={styles.preview}
                aria-label="Wishlist appearance preview"
              >
                <WishlistPresentation
                  wishlist={{ ...content, ...selection }}
                  preview
                />
              </div>
            </div>
          </div>
        </PickerDialog>
      )}
    </div>
  );
}
