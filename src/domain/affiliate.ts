import { z } from "zod";
const affiliateRules = z
  .array(
    z.object({
      merchantHosts: z.array(z.string().min(1)).min(1),
      affiliateHosts: z.array(z.string().min(1)).min(1),
      template: z.string().includes("{url}"),
    }),
  )
  .max(10);
export function affiliateTarget(original: string, configuration: unknown) {
  const url = new URL(original);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("Invalid retailer URL");
  const rules = affiliateRules.parse(configuration);
  const rule = rules.find((r) =>
    r.merchantHosts.includes(url.hostname.toLowerCase()),
  );
  if (!rule) return { url: original, affiliate: false };
  const target = new URL(
    rule.template.replaceAll("{url}", encodeURIComponent(original)),
  );
  if (
    target.protocol !== "https:" ||
    target.username ||
    target.password ||
    !rule.affiliateHosts.includes(target.hostname.toLowerCase())
  )
    throw new Error("Invalid affiliate configuration");
  return { url: target.href, affiliate: true };
}
