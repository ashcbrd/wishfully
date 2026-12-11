"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./public-page.module.css";

export function PublicCreateBar({ slug }: { slug: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const header = document.querySelector("[data-wishlist-header]");
    if (!header) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const atBottom =
          window.scrollY > 0 &&
          window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 2;
        setVisible(header.getBoundingClientRect().bottom <= 0 || atBottom);
      });
    };
    const resize = new ResizeObserver(update);
    resize.observe(header);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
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
