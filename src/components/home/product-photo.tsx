import Image from "next/image";
import { products, type Product } from "./samples";

export function ProductPhoto({ product }: { product: Product }) {
  const item = products[product];
  return item.image ? (
    <span className="product">
      <Image
        src={item.image}
        alt={item.name}
        width={80}
        height={80}
        sizes="80px"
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
