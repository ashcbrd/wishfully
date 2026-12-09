"use client";
import { useState, useSyncExternalStore } from "react";
const subscribe = () => () => {};
const canShare = () => typeof navigator.share === "function";
export function Share({
  path,
  title,
  compact = false,
}: {
  path: string;
  title: string;
  compact?: boolean;
}) {
  const wishlist = path.startsWith("/wishlists/");
  const [notice, setNotice] = useState("");
  const nativeShare = useSyncExternalStore(subscribe, canShare, () => false);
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
      <button className="secondary" type="button" onClick={copy}>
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
