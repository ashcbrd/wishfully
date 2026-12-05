"use client";
import { useState } from "react";
export function Share({ path, title }: { path: string; title: string }) {
  const [notice, setNotice] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(path, window.location.origin).href,
      );
      setNotice("Link copied.");
    } catch {
      setNotice(
        "Copy this link: " + new URL(path, window.location.origin).href,
      );
    }
  }
  return (
    <div className="share-actions">
      <button className="secondary" type="button" onClick={copy}>
        Copy link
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
          } catch {
            setNotice("Sharing canceled or unavailable.");
          }
        }}
      >
        Share
      </button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
