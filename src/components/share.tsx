"use client";
import { useState, useSyncExternalStore } from "react";
const subscribe = () => () => {};
const canShare = () => typeof navigator.share === "function";
const getOrigin = () => window.location.origin;
export function Share({
  path,
  title,
  compact = false,
  primary = false,
  showLink = false,
  linkLabel = "Public wishlist link",
}: {
  path: string;
  title: string;
  compact?: boolean;
  primary?: boolean;
  showLink?: boolean;
  linkLabel?: string;
}) {
  const wishlist = path.startsWith("/wishlists/");
  const [notice, setNotice] = useState("");
  const nativeShare = useSyncExternalStore(subscribe, canShare, () => false);
  const origin = useSyncExternalStore(subscribe, getOrigin, () => "");
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(path, window.location.origin).href,
      );
      setNotice(
        compact
          ? "Link copied."
          : wishlist
            ? "Wishlist link copied. It’s ready to share."
            : "Link copied.",
      );
    } catch {
      setNotice(
        "Copy this link: " + new URL(path, window.location.origin).href,
      );
    }
  }
  return (
    <div className={`share-actions${compact ? " share-actions-compact" : ""}`}>
      {showLink && (
        <label className="public-share-url">
          {linkLabel}
          <input
            readOnly
            value={origin + path}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      )}
      <button
        className={primary ? undefined : "secondary"}
        type="button"
        onClick={copy}
      >
        {wishlist && !compact ? "Copy wishlist link" : "Copy link"}
      </button>
      {nativeShare && (
        <button
          className="secondary"
          type="button"
          onClick={async () => {
            try {
              await navigator.share({
                title,
                url: new URL(path, window.location.origin).href,
              });
            } catch (error) {
              if (error instanceof DOMException && error.name === "AbortError")
                return;
              setNotice(
                "Sharing is unavailable. Use the copy link button instead.",
              );
            }
          }}
        >
          {wishlist && !compact ? "Share wishlist" : "Share"}
        </button>
      )}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
