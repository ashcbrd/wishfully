"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { WishlistAppearanceSettings } from "@/domain/wishlist-appearance";
import type { Result } from "@/app/forms";
import { Form } from "@/app/forms";
import { ThemePicker } from "@/components/controls/theme-picker";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { brandArtwork } from "@/components/brand-artwork";
import {
  WishlistPresentation,
  type WishlistPresentationData,
} from "./presentation";
import { wishlistThemes } from "./wishlist-theme";
import styles from "./appearance.module.css";

const covers = [
  { id: "gifts", name: "Gift wrap", artwork: brandArtwork.gift },
  { id: "hearts", name: "With love", artwork: brandArtwork.heart },
  { id: "minimal", name: "Minimal", artwork: null },
] as const;
const layouts = [
  { id: "gallery", name: "Gallery", detail: "Room for every photo" },
  { id: "list", name: "List", detail: "Easy to browse" },
] as const;

export function WishlistAppearance({
  saved,
  action,
  published = true,
  ...content
}: Pick<WishlistPresentationData, "title" | "message" | "items"> & {
  saved: WishlistAppearanceSettings;
  published?: boolean;
  action: (state: Result, data: FormData) => Promise<Result>;
}) {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState(saved);
  const launcher = useRef<HTMLButtonElement>(null);
  const dirty =
    selection.theme !== saved.theme ||
    selection.cover !== saved.cover ||
    selection.layout !== saved.layout ||
    selection.show_prices !== saved.show_prices ||
    selection.show_goals !== saved.show_goals;
  return (
    <div className={styles.launcher}>
      <h3>Make it feel like you.</h3>
      <p>Choose a cover, colors and a layout for your public wishlist.</p>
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
                disabled={!dirty}
                resetValues={false}
              >
                <fieldset className={styles.choices}>
                  <legend>Cover style</legend>
                  <div className={styles.options}>
                    {covers.map((cover) => (
                      <label className={styles.option} key={cover.id}>
                        <input
                          type="radio"
                          name="cover"
                          value={cover.id}
                          checked={selection.cover === cover.id}
                          onChange={() =>
                            setSelection({ ...selection, cover: cover.id })
                          }
                        />
                        <span className={styles.coverThumb} aria-hidden="true">
                          {cover.artwork ? (
                            <Image
                              src={cover.artwork}
                              width={72}
                              height={72}
                              alt=""
                            />
                          ) : (
                            <span className={styles.minimalThumb}>
                              A few
                              <br />
                              wishes.
                            </span>
                          )}
                        </span>
                        <span>{cover.name}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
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
                Saved: {covers.find((cover) => cover.id === saved.cover)!.name}{" "}
                · {wishlistThemes[saved.theme].name} ·{" "}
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
