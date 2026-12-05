// Keep backup and restore coverage aligned as storage-backed features are added.
export const mediaSources = [
  {
    directory: "media",
    table: "media",
    bucket: "event-media",
    parent: "event_id",
  },
  {
    directory: "free-media",
    table: "free_wishlist_images",
    bucket: "free-wishlist-media",
    parent: "item_id",
  },
];
