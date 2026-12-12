import type { CSSProperties, ReactNode, MouseEvent } from "react";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import { Icon } from "@/components/icons/icon";
import { cashGiftCategory } from "@/domain/gift-categories";
import { pesos } from "@/domain/validation";
import type { PublicGift } from "@/domain/free-wishlist";
import type {
  WishlistCover,
  WishlistLayout,
} from "@/domain/wishlist-appearance";
import styles from "./gift-card.module.css";

export function WishlistGiftGrid({
  children,
  layout = "gallery",
  design,
  giftCount,
}: {
  children: ReactNode;
  layout?: WishlistLayout;
  design?: WishlistCover;
  giftCount: number;
}) {
  return (
    <div
      className={styles.grid}
      data-layout={layout}
      data-design={design}
      data-gift-count={giftCount}
      style={
        { "--wishlist-gift-count": Math.max(1, giftCount) } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

/** The public page and its sample use the same card, sizing and reading order. */
export function WishlistGiftCard({
  item,
  image,
  children,
  showAmount = true,
  onOpen,
  expanded = false,
}: {
  item: Pick<
    PublicGift,
    | "name"
    | "kind"
    | "price"
    | "description"
    | "notes"
    | "variant"
    | "url"
    | "category"
  >;
  image?: ReactNode;
  children?: ReactNode;
  showAmount?: boolean;
  onOpen?: (event: MouseEvent<HTMLButtonElement>) => void;
  expanded?: boolean;
}) {
  const missingPrice =
    item.kind === "item" && showAmount && item.price === null;
  const missingDetails =
    item.kind === "item" && !item.description && !item.notes && !item.variant;
  return (
    <article
      data-expanded={expanded || undefined}
      data-detail-card={onOpen ? "true" : undefined}
      className={`${styles.card} gift-card${item.kind === "cash" ? ` ${styles.cash} cash-gift-card` : ""}`}
    >
      <div className={styles.photo}>
        {image ?? (
          <BrandSymbol
            name={item.kind === "cash" ? "envelope" : "gift"}
            size={96}
          />
        )}
        {item.kind === "cash" && onOpen && (
          <div className={styles.categoryBadge}>
            <Icon name={cashGiftCategory(item.category).icon} />
            <span>{cashGiftCategory(item.category).label}</span>
          </div>
        )}
      </div>
      {renderGiftDescription()}
      {onOpen && (
        <button
          type="button"
          className={styles.open}
          onClick={onOpen}
          aria-label={`View details for ${item.name}`}
          aria-haspopup="dialog"
        >
          <span>View details</span>
        </button>
      )}
      {item.kind === "cash" && (
        <div className={styles.receiving}>{children}</div>
      )}
    </article>
  );

  function renderGiftDescription() {
    return (
      <div className={styles.body}>
        {item.kind === "cash" && (
          <p className="eyebrow">
            <Icon name={cashGiftCategory(item.category).icon} />{" "}
            {cashGiftCategory(item.category).label}
          </p>
        )}
        <h3 className={styles.title}>{item.name}</h3>
        {showAmount &&
          item.price !== null &&
          (item.kind === "item" || item.price > 0) && (
            <p className={styles.price}>
              {item.kind === "cash" ? "Savings goal: " : "Around "}
              {pesos(item.price)}
            </p>
          )}
        {missingPrice && (
          <p className={styles.emptyDetail}>No estimated price added.</p>
        )}
        {item.variant && <p>{item.variant}</p>}
        {item.description && item.description.length <= 160 && (
          <p className={styles.description}>{item.description}</p>
        )}
        {(item.description.length > 160 || item.notes) && (
          <details className={styles.details} open={expanded || undefined}>
            <summary>Gift details</summary>
            {item.description.length > 160 && <p>{item.description}</p>}
            {item.notes && <p>{item.notes}</p>}
          </details>
        )}
        {missingDetails && (
          <p className={styles.emptyDetail}>No extra details added.</p>
        )}
        {item.kind !== "cash" && children}
        {item.url && (
          <a href={item.url} target="_blank" rel="noreferrer noopener ugc">
            View gift at store <Icon name="arrow" />
          </a>
        )}
      </div>
    );
  }
}
