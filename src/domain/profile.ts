export const profileImageHosts = [
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
] as const;

export type NavigationProfile = { firstName: string; image: string | null };

/** Display metadata is untrusted and is never used for authorization. */
export function navigationProfile(
  metadata: Record<string, unknown>,
): NavigationProfile {
  const name = [metadata.given_name, metadata.full_name, metadata.name].find(
    (value): value is string =>
      typeof value === "string" && Boolean(value.trim()),
  );
  const firstName = name
    ? Array.from(name.trim().split(/\s+/)[0]!).slice(0, 40).join("")
    : "Account";
  let image: string | null = null;
  const candidate = metadata.avatar_url ?? metadata.picture;
  if (typeof candidate === "string" && candidate.length <= 2048) {
    try {
      const url = new URL(candidate);
      if (
        url.protocol === "https:" &&
        profileImageHosts.some((host) => host === url.hostname) &&
        !url.port &&
        !url.username &&
        !url.password &&
        !url.hash
      )
        image = url.href;
    } catch {
      /* Missing or invalid photos use the first-name initial. */
    }
  }
  return { firstName, image };
}
