"use client";

import { useRef, useState } from "react";
import { ChoiceTabs } from "@/components/choice-tabs";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import type { PublicGift } from "@/domain/free-wishlist";
import type { WishlistLayout } from "@/domain/wishlist-appearance";
import { CashGift } from "./cash-gift";
import { WishlistGiftCard, WishlistGiftGrid } from "./gift-card";
import styles from "./collection.module.css";
import { WishlistImage } from "./wishlist-image";

type Filter = "all" | "item" | "cash";
export function WishlistCollection({
  items,
  layout,
  showPrices,
  showGoals,
  preview,
}: {
  items: PublicGift[];
  layout: WishlistLayout;
  showPrices: boolean;
  showGoals: boolean;
  preview: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const collection = useRef<HTMLDivElement>(null);
  const cashCount = items.filter((item) => item.kind === "cash").length;
  const mixed = cashCount > 0 && cashCount < items.length;
  const visible =
    mixed && filter !== "all"
      ? items.filter((item) => item.kind === filter)
      : items;
  const gifts = (
    <WishlistGiftGrid layout={layout}>
      {visible.map((item) => (
        <WishlistGiftCard
          key={item.id}
          item={item}
          showAmount={item.kind === "cash" ? showGoals : showPrices}
          image={
            item.image_id ? (
              <WishlistImage
                mediaId={item.image_id}
                alt={item.name}
                width={400}
                height={300}
                loading="lazy"
              />
            ) : undefined
          }
        >
          {item.kind === "cash" && (
            <CashGift methods={item.payment_methods} preview={preview} />
          )}
        </WishlistGiftCard>
      ))}
    </WishlistGiftGrid>
  );
  return (
    <div
      className={styles.collection}
      ref={collection}
      id={preview ? "appearance-gifts" : "wishlist-gifts"}
    >
      {mixed ? (
        <ChoiceTabs<Filter>
          label="Browse wishes"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            if (
              collection.current &&
              collection.current.getBoundingClientRect().top < 0
            )
              collection.current.scrollIntoView({
                block: "start",
                behavior: "instant",
              });
          }}
          options={[
            { value: "all", label: `All wishes (${items.length})` },
            {
              value: "item",
              label: `Gift ideas (${items.length - cashCount})`,
            },
            { value: "cash", label: `Cash gifts (${cashCount})` },
          ]}
        >
          {gifts}
        </ChoiceTabs>
      ) : (
        <>
          <div className={styles.heading}>
            <h2>
              All wishes <span>{items.length}</span>
            </h2>
            <p>Chosen with a little thought.</p>
          </div>
          {items.length ? (
            gifts
          ) : (
            <div className={styles.empty}>
              <BrandSymbol name="envelope" size={100} />
              <h3>A little room for wishes.</h3>
              <p>
                This list is just getting started. Check back for gift ideas
                soon.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
