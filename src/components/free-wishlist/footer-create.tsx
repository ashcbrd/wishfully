"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./public-page.module.css";

export function FooterCreateWishlist() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const footer = document.querySelector(".app-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(Boolean(entry && entry.intersectionRatio >= 0.98));
      },
      { threshold: [0, 0.98] },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      className={styles.createOwn}
      data-visible={visible}
      aria-hidden={!visible}
    >
      <Link
        href="/wishlists/new"
        className="button-link"
        tabIndex={visible ? 0 : -1}
      >
        Create your own wishlist
      </Link>
    </div>
  );
}
