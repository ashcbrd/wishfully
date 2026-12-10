"use client";
import Link from "next/link";
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { eventsEnabled } from "@/domain/launch";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const outdated = unstable_isUnrecognizedActionError(error);
  return (
    <>
      <h1>
        {outdated
          ? "A fresh version is ready"
          : "This page could not be loaded"}
      </h1>
      <p>
        {outdated
          ? "Wishfully was updated while this page was open. Reload to continue, then try your change again."
          : "Please try again. If the page still won’t load, come back in a few minutes."}
      </p>
      <button
        type="button"
        onClick={outdated ? () => window.location.reload() : reset}
      >
        {outdated ? "Reload page" : "Try again"}
      </button>
      <p>
        {eventsEnabled ? (
          <Link href="/login">Host sign in</Link>
        ) : (
          <Link href="/">Return home</Link>
        )}
      </p>
    </>
  );
}
