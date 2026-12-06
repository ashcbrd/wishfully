"use client";
import { useState } from "react";
export function Share({ path, title }: { path: string; title: string }) {
  const wishlist = path.startsWith("/wishlists/");
  const [notice, setNotice] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(path, window.location.origin).href,
      );
      setNotice(
        wishlist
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
    <div className="share-actions">
      <button className="secondary" type="button" onClick={copy}>
        {wishlist ? "Copy wishlist link" : "Copy link"}
      </button>
      <button
        className="secondary"
        type="button"
        onClick={async () => {
          try {
            if (navigator.share)
              await navigator.share({
                title,
                url: new URL(path, window.location.origin).href,
              });
            else await copy();
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError")
              return;
            setNotice(
              "Sharing is unavailable. Use the copy link button instead.",
            );
          }
        }}
      >
        {wishlist ? "Share wishlist" : "Share"}
      </button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
