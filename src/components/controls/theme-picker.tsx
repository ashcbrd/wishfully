"use client";

import { useId } from "react";
import { wishlistThemeIds, type WishlistTheme } from "@/domain/wishlist-theme";
import { wishlistThemes } from "@/components/free-wishlist/wishlist-theme";
import styles from "./theme-picker.module.css";

export function ThemePicker({
  value,
  onChange,
  name,
}: {
  value: WishlistTheme;
  onChange: (value: WishlistTheme) => void;
  name?: string;
}) {
  const id = useId();
  return (
    <fieldset className={styles.picker}>
      <legend>Color palette</legend>
      <div className={styles.options}>
        {wishlistThemeIds.map((theme) => {
          const palette = wishlistThemes[theme];
          return (
            <label key={theme} className={styles.option}>
              <input
                type="radio"
                name={name ?? `${id}-theme`}
                value={theme}
                checked={value === theme}
                onChange={() => onChange(theme)}
              />
              <span className={styles.swatch} aria-hidden="true">
                {[palette.accent, palette.medium, palette.soft].map((color) => (
                  <span key={color} style={{ backgroundColor: color }} />
                ))}
              </span>
              <span>{palette.name}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
