import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
export default function NotFound() {
  return (
    <>
      <PageIntro
        eyebrow="LET’S GET YOU BACK"
        title="Page unavailable"
        icon="envelope"
      />
      <p>
        Check that you copied the full link, or ask the person who shared it for
        another one. The page may have expired or been removed.
      </p>
      <Link href="/">Return home</Link>
    </>
  );
}
