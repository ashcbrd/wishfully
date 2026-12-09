import Image from "next/image";
import { products, type Product } from "./samples";

export function ProductPhoto({
  product,
  size = 80,
}: {
  product: Product;
  size?: number;
}) {
  const item = products[product];
  return item.image ? (
    <span className="product">
      <Image
        src={item.image}
        alt={item.name}
        width={size}
        height={size}
        sizes={`${size}px`}
      />
    </span>
  ) : (
    <span
      className={`product product-${product}`}
      role="img"
      aria-label={item.name}
    />
  );
}
