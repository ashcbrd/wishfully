import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import { Icon } from "../icons/icon";
import { peso, products } from "./samples";
import styles from "./wish-demo.module.css";

/** Decorative examples only. The surrounding preview button supplies a stable accessible name. */
export function WishDemo({ cash = false }: { cash?: boolean }) {
  const gift = products.headphones;
  return (
    <span
      className={styles.demo}
      data-demo={cash ? "cash" : "item"}
      aria-hidden="true"
    >
      <span className={styles.viewport}>
        <span className={styles.phase} data-demo-phase="0">
          <Image
            className={styles.product}
            src={cash ? brandArtwork.heart : gift.image}
            alt=""
            width={260}
            height={180}
            sizes="(max-width: 500px) 180px, 260px"
          />
          <span className={styles.caption}>
            <strong>{cash ? "A little help getting there." : gift.name}</strong>
            <span>
              {cash ? "Any amount is appreciated." : peso(gift.price)}
            </span>
          </span>
        </span>
        <span className={styles.phase} data-demo-phase="1">
          <span className={styles.detailTitle}>
            {cash ? "A way to send a gift." : "Exactly this one."}
          </span>
          <span className={styles.detailRow}>
            <span>{cash ? "Method" : "Colour"}</span>
            <strong>{cash ? "Wallet or bank" : "Cream"}</strong>
          </span>
          <span className={styles.detailRow}>
            <span>{cash ? "For" : "Price"}</span>
            <strong>{cash ? "Sofia" : peso(gift.price)}</strong>
          </span>
          <span className={styles.note}>
            {cash
              ? "Add your receiving details or payment QR."
              : "“The cream ones, please.”"}
          </span>
        </span>
        <span className={styles.phase} data-demo-phase="2">
          {cash ? (
            <>
              <Image
                className={styles.qr}
                src="/samples/payment-qr-demo.png"
                alt=""
                width={112}
                height={112}
              />
              <span className={styles.caption}>
                <strong>Your payment QR</strong>
                <span>Sample only. Not for payments.</span>
              </span>
            </>
          ) : (
            <>
              <Image
                className={`${styles.product} ${styles.smallProduct}`}
                src={gift.image}
                alt=""
                width={150}
                height={100}
              />
              <span className={styles.storeLink}>
                <Icon name="link" /> Store link added <Icon name="arrow" />
              </span>
              <span className={styles.note}>
                A link to the exact one you love.
              </span>
            </>
          )}
        </span>
      </span>
      <span className={styles.progress}>
        {(cash
          ? ["Your wish", "Details", "Payment QR"]
          : ["Your wish", "Details", "Store link"]
        ).map((label, index) => (
          <span
            className={styles.progressStep}
            key={label}
            data-demo-phase={index}
          >
            <span className={styles.track}>
              <span />
            </span>
            {label}
          </span>
        ))}
      </span>
    </span>
  );
}
