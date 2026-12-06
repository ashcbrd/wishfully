"use client";
import { useState } from "react";
import { ChoiceTabs } from "@/components/choice-tabs";
import { GiftFields } from "@/components/gift-fields";
import type { FreeGift } from "@/domain/free-wishlist";

export function WishlistGiftFields({ value }: { value?: FreeGift }) {
  const [kind, setKind] = useState<"item" | "cash">(value?.kind ?? "item");
  const fields = <GiftFields value={value} simple cash={kind === "cash"} />;
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      {value ? (
        fields
      ) : (
        <ChoiceTabs
          label="Gift type"
          options={[
            { value: "item", label: "An item" },
            { value: "cash", label: "A cash gift" },
          ]}
          value={kind}
          onChange={setKind}
        >
          {fields}
        </ChoiceTabs>
      )}
      {kind === "cash" && (
        <p className="subtle">
          Name what you’re saving for, or simply say “Pamasko”. After saving,
          add a payment method and QR code. Any amount is welcome; Wishfully
          does not track contributions.
        </p>
      )}
    </>
  );
}
