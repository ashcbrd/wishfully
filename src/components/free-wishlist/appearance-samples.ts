import type { PublicGift } from "@/domain/free-wishlist";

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

/** Display-only fixtures for an empty appearance preview, never form values. */
export const appearanceSampleItems: PublicGift[] = [
  {
    ...defaults,
    id: "preview-headphones",
    kind: "item",
    name: "Wireless headphones",
    price: 249000,
    notes: "For favourite playlists and a little quiet time.",
  },
  {
    ...defaults,
    id: "preview-dinnerware",
    kind: "item",
    name: "Ivory dinnerware set",
    price: 349000,
    notes: "For dinners with my favourite people.",
  },
  {
    ...defaults,
    id: "preview-coffee",
    kind: "item",
    name: "Espresso machine",
    price: 899000,
    notes: "For slow mornings at home.",
  },
  {
    ...defaults,
    id: "preview-travel",
    kind: "cash",
    name: "A little travel fund",
    description: "For the next adventure. Sample gift for preview only.",
  },
];

export const appearanceSamplePhotos: Record<string, string> = {
  "preview-headphones": "/hero/cream-headphones.png",
  "preview-dinnerware": "/hero/dinnerware-photo.png",
  "preview-coffee": "/hero/espresso-photo.png",
};
