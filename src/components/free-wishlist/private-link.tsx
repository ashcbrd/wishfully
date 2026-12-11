"use client";
import { useState } from "react";
export function PrivateWishlistLink({ path }: { path: string }) {
  const [notice, setNotice] = useState("");
  return (
    <div className="private-wishlist-link">
      <p>
        <strong>Come back to edit.</strong> This browser remembers your list.
        Keep a copy of your private editing link too. Anyone with it can change
        or delete your wishlist, so never share it with guests.
      </p>
      <button
        className="secondary"
        type="button"
        onClick={async () => {
          const url = new URL(path, window.location.origin).href;
          try {
            await navigator.clipboard.writeText(url);
            setNotice(
              "Private editing link copied. Save it somewhere only you can access.",
            );
          } catch {
            setNotice(
              "Copying was blocked. Try again in your browser, or save this wishlist to a free account.",
            );
          }
        }}
      >
        Copy private editing link
      </button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
