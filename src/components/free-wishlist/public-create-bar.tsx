"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import styles from "./public-page.module.css";

export function PublicCreateBar({ slug }: { slug?: string }) {
  const createHref = slug ? `/wishlists/new?from=${slug}` : "/wishlists/new";
  const [visible, setVisible] = useState(false);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const gifts = document.getElementById("wishlist-gifts");
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const lastGift = gifts?.querySelector("article:last-child");
        setVisible(
          window.scrollY > 0 &&
            Boolean(
              lastGift &&
              lastGift.getBoundingClientRect().top < window.innerHeight - 100,
            ),
        );
        setFooter(document.getElementById("public-wishlist-footer-action"));
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const resize = new ResizeObserver(update);
    if (gifts) resize.observe(gifts);
    update();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <>
      {footer &&
        createPortal(
          <div className={styles.desktopCreate}>
            <Link href={createHref} className="button-link">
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
          href={createHref}
          className="button-link"
          tabIndex={visible ? 0 : -1}
        >
          Create your own wishlist
        </Link>
      </div>
    </>
  );
}
