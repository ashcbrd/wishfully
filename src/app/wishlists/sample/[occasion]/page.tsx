import { notFound } from "next/navigation";
import { SampleWishlist } from "@/components/home/sample-wishlist";
import { occasions, type Occasion } from "@/components/home/samples";

type Props = { params: Promise<{ occasion: string }> };
export default async function SampleWishlistPage({ params }: Props) {
  const { occasion } = await params;
  if (!Object.hasOwn(occasions, occasion)) notFound();
  return <SampleWishlist occasion={occasion as Occasion} />;
}
