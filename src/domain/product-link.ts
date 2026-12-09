/** Add HTTPS to a bare store address without rewriting explicit URL schemes. */
export function normalizeProductLink(value: string): string {
  const link = value.trim();
  if (!link) return "";
  if (/^[a-z][a-z\d+.-]*:/i.test(link))
    return link.replace(/^https:\/\//i, "https://");
  const candidate = link.startsWith("//") ? `https:${link}` : `https://${link}`;
  try {
    const url = new URL(candidate);
    // Leave incomplete addresses and pasted non-link text for validation.
    if (
      !url.hostname.includes(".") ||
      url.username ||
      url.password ||
      /[\s\\]/.test(link)
    )
      return link;
    return candidate;
  } catch {
    return link;
  }
}
