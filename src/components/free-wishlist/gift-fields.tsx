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
          Save your cash gift, then add your wallet or bank details and an
          optional payment QR. A savings goal tells people what you’re saving
          for. It doesn’t track how much you’ve received.
        </p>
      )}
    </>
  );
}
