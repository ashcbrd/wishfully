"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>This page could not be loaded</h1>
      <p>
        For host tools, sign in first. If the problem continues, check the
        service configuration or contact the operator. Private details are not
        included in this message.
      </p>
      <button type="button" onClick={reset}>
        Try again
      </button>
      <p>
        <Link href="/login">Host sign in</Link>
      </p>
    </>
  );
}
