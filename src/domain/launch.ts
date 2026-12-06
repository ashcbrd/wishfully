// Deliberately opt in at build time when the invitation release is ready.
export const eventsEnabled = process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true";

export function isEventPath(pathname: string) {
  return (
    /^\/(new|dashboard|events|w|wishlist|i|manage|respond|reservations|recover|go|payments)(\/|$)/.test(
      pathname,
    ) || /^\/api\/(calendar|events|media|payments|qr)(\/|$)/.test(pathname)
  );
}
