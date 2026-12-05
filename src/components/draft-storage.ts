"use client";
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("wishlist-drafts", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("media");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function draftArtwork(value?: File | null) {
  const db = await database();
  try {
    return await new Promise<File | undefined>((resolve, reject) => {
      const tx = db.transaction(
        "media",
        value === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("media");
      const request =
        value === undefined
          ? store.get("cover")
          : value === null
            ? store.delete("cover")
            : store.put(value, "cover");
      tx.oncomplete = () =>
        resolve(value === undefined ? request.result : undefined);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
