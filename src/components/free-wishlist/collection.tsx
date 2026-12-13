"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { isSpecialDesign } from "@/domain/special-designs";
import { wishlistDesigns } from "./designs";
import { PickerDialog } from "@/components/controls/picker-dialog";
import { ChoiceTabs } from "@/components/choice-tabs";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import type { PublicGift } from "@/domain/free-wishlist";
import type { WishlistCover } from "@/domain/wishlist-appearance";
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
  showPrices,
  showGoals,
  preview,
  design = "gifts",
  sampleContent,
}: {
  items: PublicGift[];
  showPrices: boolean;
  showGoals: boolean;
  preview: boolean;
  design?: WishlistCover;
  sampleContent?: SampleGiftContent;
}) {
  const [selected, setSelected] = useState<PublicGift | null>(null);
  const [dialogStyle, setDialogStyle] = useState<CSSProperties>({});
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
    <WishlistGiftGrid design={design} giftCount={visible.length}>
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
                const card = event.currentTarget.closest("article")!;
                const computed = getComputedStyle(card);
                const variables = [
                  "--accent",
                  "--wishlist-soft",
                  "--wishlist-medium",
                  "--wishlist-highlight",
                  "--wishlist-paper",
                  "--wishlist-ink",
                  "--wishlist-muted",
                  "--wishlist-line",
                  "--wishlist-card-radius",
                  "--wishlist-card-shadow",
                  "--wishlist-photo",
                ];
                setDialogStyle({
                  ...Object.fromEntries(
                    variables.map((name) => [
                      name,
                      computed.getPropertyValue(name),
                    ]),
                  ),
                  backgroundColor:
                    computed.backgroundColor === "rgba(0, 0, 0, 0)"
                      ? computed.getPropertyValue("--wishlist-paper")
                      : computed.backgroundColor,
                } as CSSProperties);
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
              height={400}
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
      data-design={design}
      ref={collection}
      id={preview ? "appearance-gifts" : "wishlist-gifts"}
    >
      {selected && (
        <PickerDialog
          title={selected.name}
          onClose={() => setSelected(null)}
          className={`${styles.giftDialog} ${selected.kind === "item" ? styles.productDialog : ""}`}
          style={dialogStyle}
        >
          {isSpecialDesign(design) && (
            <div className={styles.illustratedBanner}>
              <p>{wishlistDesigns[design].note}</p>
              <img
                src={wishlistDesigns[design].artwork}
                alt=""
                width={100}
                height={80}
              />
            </div>
          )}
          {renderCard(selected, false)}
        </PickerDialog>
      )}
      <div className={styles.heading}>
        <h2>
          The wishlist <span>{visible.length}</span>
        </h2>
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
