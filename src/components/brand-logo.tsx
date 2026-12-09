import Image from "next/image";
import styles from "./brand-logo.module.css";

/** The 3D ribbon mark and original rounded wordmark share one responsive lockup. */
export function BrandLogo({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`${styles.logo}${light ? ` ${styles.light}` : ""}`}
      aria-hidden="true"
    >
      <Image
        className={styles.mark}
        src="/brand/wishfully-mark-ribbon.webp"
        alt=""
        width={512}
        height={341}
        sizes="72px"
        loading="eager"
      />
      <span className={styles.wordmark}>
        <Image
          src="/brand/wishfully-logo-v3.png"
          alt=""
          width={2166}
          height={726}
          sizes="(max-width: 350px) 120px, (max-width: 500px) 150px, 192px"
          loading="eager"
        />
      </span>
    </span>
  );
}
