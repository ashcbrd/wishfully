import { Shared } from "@/components/shared-invitation";
export const dynamic = "force-dynamic";
export default function Wishlist(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string; budget?: string }>;
}) {
  return <Shared {...props} wishlistOnly />;
}
