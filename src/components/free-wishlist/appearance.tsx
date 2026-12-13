"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  wishlistCoverIds,
  type WishlistAppearanceSettings,
} from "@/domain/wishlist-appearance";
import {
  isSpecialDesign,
  specialDesignLocked,
  designIsLocked,
  designAccessLabel,
  type SpecialDesign,
} from "@/domain/special-designs";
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
import {
  appearanceSampleItems,
  appearanceSamplePhotos,
} from "./appearance-samples";

export function WishlistAppearance({
  saved,
  designAccess = { referrals: 0, unlocked: [] },
  action,
  published = true,
  member,
  wishlistId,
  unlock,
  ...content
}: Pick<
  WishlistPresentationData,
  "title" | "message" | "items" | "display_name"
> & {
  saved: WishlistAppearanceSettings;
  designAccess?: { referrals: number; unlocked: SpecialDesign[] };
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
  const exclusiveLocked = specialDesignLocked(
    selection.cover,
    designAccess.unlocked,
  );
  const locked = designIsLocked(
    selection.cover,
    member,
    designAccess.unlocked,
    isFreeWishlistDesign,
  );
  const showSamples = content.items.length === 0;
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
    selection.show_prices !== saved.show_prices ||
    selection.show_goals !== saved.show_goals;
  return (
    <div className={styles.launcher}>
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
          <Form
            action={action}
            label="Save appearance"
            disabled={!dirty || locked}
            className={`app-shell ${styles.workspace}`}
            resetValues={false}
          >
            <div className={styles.controls}>
              <p>Make a few changes. See them here before you share.</p>
              <fieldset className={styles.choices}>
                <legend>Wishlist design</legend>
                <div
                  className={styles.options}
                  style={wishlistThemeStyle(selection.theme, selection.cover)}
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
                            {designAccessLabel(cover.id)}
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
              {locked && !exclusiveLocked && (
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
              <p className={styles.hint}>
                Invite friends through your public wishlist link. Three new
                accounts publishing their first wishlist unlock Velvet, Daydream
                and Conservatory together. Progress:{" "}
                {Math.min(designAccess.referrals, 3)} / 3. Christmas is
                available to signed-in users through January 6, 2027.
              </p>
              {!isSpecialDesign(selection.cover) ? (
                <ThemePicker
                  name="theme"
                  value={selection.theme}
                  onChange={(theme) => setSelection({ ...selection, theme })}
                />
              ) : (
                <input type="hidden" name="theme" value={selection.theme} />
              )}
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
              {exclusiveLocked && (
                <p role="status">
                  {selection.cover === "christmas"
                    ? "Sign in during the Christmas season to use this design."
                    : "Share your public wishlist link. All three designs unlock after 3 qualifying referrals."}
                </p>
              )}
              <p className={styles.hint}>
                {published
                  ? "Changes appear on your public link after you save."
                  : "Your design stays private until you publish."}{" "}
                Story designs are chosen separately.
              </p>
              <p className={styles.saved}>
                Saved: {wishlistDesigns[saved.cover].name} ·{" "}
                {wishlistThemes[saved.theme].name}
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
                  {showSamples
                    ? "Sample gifts · preview only"
                    : dirty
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
                  wishlist={{
                    ...content,
                    ...selection,
                    items: showSamples ? appearanceSampleItems : content.items,
                  }}
                  sampleContent={
                    showSamples
                      ? Object.fromEntries(
                          Object.entries(appearanceSamplePhotos).map(
                            ([id, src]) => [
                              id,
                              {
                                image: (
                                  <Image
                                    src={src}
                                    width={400}
                                    height={400}
                                    alt=""
                                  />
                                ),
                              },
                            ],
                          ),
                        )
                      : undefined
                  }
                  preview
                />
              </div>
            </div>
          </Form>
        </PickerDialog>
      )}
    </div>
  );
}
