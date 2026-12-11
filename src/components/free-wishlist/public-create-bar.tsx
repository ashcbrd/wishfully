"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import styles from "./public-page.module.css";

export function PublicCreateBar({ slug }: { slug: string }) {
  const [visible, setVisible] = useState(false);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setVisible(window.scrollY > 0);
        setFooter(document.getElementById("public-wishlist-footer-action"));
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <>
      {footer &&
        createPortal(
          <div className={styles.desktopCreate}>
            <Link href={`/wishlists/new?from=${slug}`} className="button-link">
              Create your own wishlist
            </Link>
          </div>,
          footer,
        )}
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
    </>
  );
}
