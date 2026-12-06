"use client";
import { useState } from "react";
export function PrivateWishlistLink({ path }: { path: string }) {
  const [notice, setNotice] = useState("");
  return (
    <div className="private-wishlist-link">
      <p>
        <strong>Keep your editing link safe.</strong> Anyone with it can change
        or delete this wishlist. Share the public wishlist link with friends.
        This browser remembers your most recent list. Save it to a free account
        to find it again if you lose this link.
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
              "Copy your private editing link from the address bar and keep it safe.",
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
