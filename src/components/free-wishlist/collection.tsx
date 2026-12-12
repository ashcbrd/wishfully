"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { ChoiceTabs } from "@/components/choice-tabs";
import { Icon } from "@/components/icons/icon";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import type { PublicGift } from "@/domain/free-wishlist";
import type {
  WishlistCover,
  WishlistLayout,
} from "@/domain/wishlist-appearance";
import { CashGift } from "./cash-gift";
import { WishlistGiftCard, WishlistGiftGrid } from "./gift-card";
import styles from "./collection.module.css";
import { WishlistImage } from "./wishlist-image";

export type SampleGiftContent = Record<
  string,
  { image?: ReactNode; receivingDetails?: ReactNode }
>;

type Filter = "all" | "item" | "cash";
export function WishlistCollection({
  items,
  layout,
  showPrices,
  showGoals,
  preview,
  design = "gifts",
  sampleContent,
}: {
  items: PublicGift[];
  layout: WishlistLayout;
  showPrices: boolean;
  showGoals: boolean;
  preview: boolean;
  design?: WishlistCover;
  sampleContent?: SampleGiftContent;
}) {
  const [view, setView] = useState(layout);
  const [selected, setSelected] = useState<PublicGift | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !selected) trigger.current?.focus();
    wasOpen.current = Boolean(selected);
  }, [selected]);
  const [filter, setFilter] = useState<Filter>("all");
  const collection = useRef<HTMLDivElement>(null);
  const cashCount = items.filter((item) => item.kind === "cash").length;
  const mixed = cashCount > 0 && cashCount < items.length;
  const visible =
    mixed && filter !== "all"
      ? items.filter((item) => item.kind === filter)
      : items;
  const gifts = (
    <WishlistGiftGrid
      layout={view}
      design={design}
      giftCount={visible.filter((item) => item.kind === "item").length}
    >
      {visible.map((item) => renderCard(item, true))}
    </WishlistGiftGrid>
  );
  function renderCard(item: PublicGift, compact: boolean) {
    return (
      <WishlistGiftCard
        key={item.id}
        item={item}
        expanded={!compact}
        onOpen={
          compact
            ? (event) => {
                trigger.current = event.currentTarget;
                setSelected(item);
              }
            : undefined
        }
        showAmount={item.kind === "cash" ? showGoals : showPrices}
        image={
          sampleContent?.[item.id]?.image ??
          (item.image_id ? (
            <WishlistImage
              mediaId={item.image_id}
              alt={item.name}
              width={400}
              height={300}
              loading="lazy"
            />
          ) : undefined)
        }
      >
        {item.kind === "cash" &&
          (sampleContent?.[item.id]?.receivingDetails ?? (
            <CashGift methods={item.payment_methods} preview={preview} />
          ))}
      </WishlistGiftCard>
    );
  }
  return (
    <div
      className={styles.collection}
      ref={collection}
      id={preview ? "appearance-gifts" : "wishlist-gifts"}
    >
      {selected && (
        <PickerDialog
          title={selected.name}
          onClose={() => setSelected(null)}
          className={styles.giftDialog}
        >
          {renderCard(selected, false)}
        </PickerDialog>
      )}
      <div className={styles.heading}>
        <h2>
          The wishlist <span>{visible.length}</span>
        </h2>
        {!preview && items.length > 1 && (
          <div className={styles.layouts} role="group" aria-label="Gift layout">
            {(["gallery", "list"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-label={value === "gallery" ? "Gallery view" : "List view"}
                aria-pressed={view === value}
                onClick={() => setView(value)}
              >
                <Icon name={value === "gallery" ? "grid" : "list"} />
              </button>
            ))}
          </div>
        )}
      </div>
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
