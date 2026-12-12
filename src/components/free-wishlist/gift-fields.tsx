"use client";
import { useEffect, useRef, useState } from "react";
import { ChoiceTabs } from "@/components/choice-tabs";
import { WishlistProductFields } from "./product-fields";
import type { FreeGift, WishlistAccess } from "@/domain/free-wishlist";
import { PaymentFields } from "./payment-fields";

export function WishlistGiftFields({
  value,
  access,
  canUploadPaymentQr,
}: {
  value?: FreeGift;
  access: WishlistAccess;
  canUploadPaymentQr: boolean;
}) {
  const [kind, setKind] = useState<"item" | "cash">(value?.kind ?? "item");
  const kindInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = kindInput.current!;
    const form = input.form;
    const restore = () => {
      if (input.value === "cash" || input.value === "item")
        setKind(input.value);
    };
    form?.addEventListener("wishfully:restore", restore);
    return () => form?.removeEventListener("wishfully:restore", restore);
  }, []);
  const fields = (
    <WishlistProductFields
      value={value}
      access={access}
      cash={kind === "cash"}
    />
  );
  return (
    <>
      <input ref={kindInput} type="hidden" name="kind" value={kind} />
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
      {!value && (
        <fieldset
          className="wishlist-cash-setup"
          hidden={kind !== "cash"}
          disabled={kind !== "cash"}
        >
          <legend>Where can they send a cash gift?</legend>
          <PaymentFields
            optional
            includeQr
            access={access}
            canUploadPaymentQr={canUploadPaymentQr}
          />
        </fieldset>
      )}
      {kind === "cash" && (
        <p className="subtle">
          Wishfully doesn’t collect money or track transfers. A savings goal
          only tells people what you’re saving for.
        </p>
      )}
    </>
  );
}
