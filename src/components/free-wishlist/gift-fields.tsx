"use client";
import { useState } from "react";
import { ChoiceTabs } from "@/components/choice-tabs";
import { WishlistProductFields } from "./product-fields";
import type { FreeGift, WishlistAccess } from "@/domain/free-wishlist";

export function WishlistGiftFields({
  value,
  access,
}: {
  value?: FreeGift;
  access: WishlistAccess;
}) {
  const [kind, setKind] = useState<"item" | "cash">(value?.kind ?? "item");
  const fields = (
    <WishlistProductFields
      value={value}
      access={access}
      cash={kind === "cash"}
    />
  );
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
