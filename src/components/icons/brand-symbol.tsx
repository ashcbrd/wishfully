import Image from "next/image";
import styles from "./icons.module.css";

type BrandSymbolName = "envelope" | "gift" | "calendar" | "link" | "seal";

/** Original sculptural artwork for 40px and larger, never an unlabeled control. */
export function BrandSymbol({
  name,
  size = 48,
}: {
  name: BrandSymbolName;
  size?: number;
}) {
  return (
    <Image
      className={styles.symbol}
      src={`/icons/${name}.webp`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
    />
  );
}
