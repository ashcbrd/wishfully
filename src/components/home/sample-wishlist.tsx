import { isSpecialDesign } from "@/domain/special-designs";
import type { WishlistCover } from "@/domain/wishlist-appearance";
import Link from "next/link";
import { WishlistPresentation } from "../free-wishlist/presentation";
import { PaymentDetails } from "../free-wishlist/cash-gift";
import { PublicCreateBar } from "../free-wishlist/public-create-bar";
import publicStyles from "../free-wishlist/public-page.module.css";
import { ProductPhoto } from "./product-photo";
import { occasions, products, type Occasion } from "./samples";
import styles from "./sample-wishlist.module.css";

/** Fixture content only. The header, collection and controls are the public renderer. */
export function SampleWishlist({
  occasion,
  cover = "gifts",
}: {
  occasion: Occasion;
  cover?: WishlistCover;
}) {
  const event = occasions[occasion];
  const illustrated = isSpecialDesign(cover);
  const gifts = illustrated
    ? (["headphones", "espresso", "dinnerware"] as const)
    : event.gifts;
  const defaults = {
    price: null,
    quantity: 1,
    url: "",
    variant: "",
    notes: "",
    description: "",
    image_id: null,
    payment_methods: [],
  };
  return (
    <div className={`free-wishlist-public ${publicStyles.page}`}>
      <div className={styles.topbar}>
        <Link href="/">Back to home</Link>
        <span>Sample wishlist</span>
      </div>
      <WishlistPresentation
        headingId="sample-heading"
        wishlist={{
          title: illustrated ? "A few things I’d love." : event.wishlistTitle,
          display_name: illustrated ? "Ash" : undefined,
          message:
            occasion === "christmas"
              ? "For anyone asking what I’d like this Christmas, here are a few ideas. No pressure, and thank you for thinking of me."
              : "A few gift ideas for anyone who asks. Thank you for thinking of me.",
          theme: "wishfully",
          cover,
          show_prices: true,
          show_goals: true,
          items: [
            ...gifts.map((id) => ({
              ...defaults,
              id,
              name: products[id].name,
              kind: "item" as const,
              price: products[id].price * 100,
            })),
            {
              ...defaults,
              id: "sample-cash",
              name: "A travel fund",
              kind: "cash",
              description: "For my next adventure. Any amount is appreciated.",
            },
          ],
        }}
        sampleContent={{
          ...Object.fromEntries(
            gifts.map((id) => [
              id,
              { image: <ProductPhoto product={id} size={400} /> },
            ]),
          ),
          "sample-cash": {
            receivingDetails: (
              <div className="sample-cash-gift">
                <PaymentDetails
                  sample
                  method={{
                    provider: "Example wallet or bank",
                    recipient: "Sample recipient",
                    account: "SAMPLE ONLY. NOT AN ACCOUNT.",
                    qr: {
                      image: "/samples/payment-qr-demo.png",
                      download: "/samples/payment-qr-demo.png",
                    },
                  }}
                />
              </div>
            ),
          },
        }}
      />
      <div className={styles.footer}>
        <p>
          This is a sample with example prices. Gifts aren’t reserved here, and
          the sample QR cannot receive money.
        </p>
      </div>
      <PublicCreateBar />
    </div>
  );
}
