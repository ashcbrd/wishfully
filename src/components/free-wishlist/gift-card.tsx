import type { ReactNode } from "react";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import { Icon } from "@/components/icons/icon";
import { pesos } from "@/domain/validation";
import type { PublicGift } from "@/domain/free-wishlist";
import type { WishlistLayout } from "@/domain/wishlist-appearance";
import styles from "./gift-card.module.css";

export function WishlistGiftGrid({
  children,
  layout = "gallery",
}: {
  children: ReactNode;
  layout?: WishlistLayout;
}) {
  return (
    <div className={styles.grid} data-layout={layout}>
      {children}
    </div>
  );
}

/** The public page and its sample use the same card, sizing and reading order. */
export function WishlistGiftCard({
  item,
  image,
  children,
  sample = false,
  showAmount = true,
}: {
  item: Pick<
    PublicGift,
    "name" | "kind" | "price" | "description" | "notes" | "variant" | "url"
  >;
  image?: ReactNode;
  children?: ReactNode;
  sample?: boolean;
  showAmount?: boolean;
}) {
  const Heading = sample ? "h3" : "h2";
  return (
    <article
      className={`${styles.card} gift-card${item.kind === "cash" ? " cash-gift-card" : ""}`}
    >
      <div className={styles.photo}>
        {image ?? (
          <BrandSymbol
            name={item.kind === "cash" ? "envelope" : "gift"}
            size={96}
          />
        )}
      </div>
      <div className={styles.body}>
        {item.kind === "cash" && <p className="eyebrow">A CASH GIFT</p>}
        <Heading className={styles.title}>{item.name}</Heading>
        {showAmount &&
          item.price !== null &&
          (item.kind === "item" || item.price > 0) && (
            <p className={styles.price}>
              {item.kind === "cash" ? "Savings goal: " : "Around "}
              {pesos(item.price)}
            </p>
          )}
        {item.variant && <p>{item.variant}</p>}
        {item.description && item.description.length <= 160 && (
          <p className={styles.description}>{item.description}</p>
        )}
        {(item.description.length > 160 || item.notes) && (
          <details className={styles.details}>
            <summary>Gift details</summary>
            {item.description.length > 160 && <p>{item.description}</p>}
            {item.notes && <p>{item.notes}</p>}
          </details>
        )}
        {children}
        {item.url && (
          <a href={item.url} target="_blank" rel="noreferrer noopener ugc">
            View gift at store <Icon name="arrow" />
          </a>
        )}
      </div>
    </article>
  );
}
