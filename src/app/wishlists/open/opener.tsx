"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { openPrivateWishlist } from "./actions";
export function PrivateWishlistOpener() {
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = window.location.hash.slice(1);
    // Fragments never reach HTTP access logs. Remove it from browser history too.
    window.history.replaceState(null, "", window.location.pathname);
    void openPrivateWishlist(token)
      .then((result) => {
        if (result.link) window.location.replace(result.link);
        else
          setError(
            result.error ??
              "We couldn’t open this wishlist. Open your saved link to try again.",
          );
      })
      .catch(() =>
        setError(
          "We couldn’t open this wishlist. Open your saved link to try again.",
        ),
      );
  }, []);
  return (
    <section>
      <h1>
        {error ? "Couldn’t open your wishlist" : "Opening your wishlist…"}
      </h1>
      {error && (
        <>
          <p role="alert">{error}</p>
          <Link href="/login">Sign in to your account</Link>
        </>
      )}
    </section>
  );
}
