"use client";
import Link from "next/link";
import { eventsEnabled } from "@/domain/launch";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>This page could not be loaded</h1>
      <p>
        Please try again. If the page still won’t load, come back in a few
        minutes.
      </p>
      <button type="button" onClick={reset}>
        Try again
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
