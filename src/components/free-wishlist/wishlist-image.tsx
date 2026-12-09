"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import type { WishlistAccess } from "@/domain/free-wishlist";

const OwnerAccess = createContext<WishlistAccess | null>(null);
export function WishlistMediaProvider({
  access,
  children,
}: {
  access: WishlistAccess;
  children: ReactNode;
}) {
  return <OwnerAccess.Provider value={access}>{children}</OwnerAccess.Provider>;
}

export function WishlistImage({
  mediaId,
  alt,
  ...props
}: Omit<ComponentPropsWithoutRef<"img">, "src"> & {
  mediaId: string;
  alt: string;
}) {
  const access = useContext(OwnerAccess);
  const key = access ? ("token" in access ? access.token : access.id) : null;
  const account = access !== null && "id" in access;
  const [source, setSource] = useState<{
    id: string;
    key: string;
    url: string;
  } | null>(null);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void (async () => {
      try {
        const response = await fetch(`/api/wishlist-image/${mediaId}`, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(account ? { id: key } : { token: key }),
          signal: controller.signal,
        });
        if (!response.ok) return;
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setSource({ id: mediaId, key, url: objectUrl });
      } catch {
        /* The same empty image state handles unavailable draft media. */
      }
    })();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId, key, account]);
  const src = key
    ? source?.id === mediaId && source.key === key
      ? source.url
      : undefined
    : `/api/wishlist-image/${mediaId}`;
  return <img {...props} alt={alt} src={src} />;
}
