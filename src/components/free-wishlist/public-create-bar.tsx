"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./public-page.module.css";

export function PublicCreateBar({ slug }: { slug: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const header = document.querySelector("[data-wishlist-header]");
    if (!header) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(Boolean(entry && entry.boundingClientRect.bottom <= 0));
      },
      { threshold: 0 },
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      className={styles.createOwn}
      data-visible={visible}
      aria-hidden={!visible}
    >
      <Link
        href={`/wishlists/new?from=${slug}`}
        className="button-link"
        tabIndex={visible ? 0 : -1}
      >
        Create your own wishlist
      </Link>
    </div>
  );
}
