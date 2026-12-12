import { isSpecialDesign } from "@/domain/special-designs";
import { notFound } from "next/navigation";
import { SampleWishlist } from "@/components/home/sample-wishlist";
import { occasions, type Occasion } from "@/components/home/samples";

type Props = {
  params: Promise<{ occasion: string }>;
  searchParams: Promise<{ design?: string }>;
};
export default async function SampleWishlistPage({
  params,
  searchParams,
}: Props) {
  const { occasion } = await params;
  if (!Object.hasOwn(occasions, occasion)) notFound();
  const { design } = await searchParams;
  return (
    <SampleWishlist
      occasion={occasion as Occasion}
      cover={design && isSpecialDesign(design) ? design : undefined}
    />
  );
}
