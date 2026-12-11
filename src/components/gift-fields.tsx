import type { ComponentProps, ReactNode } from "react";
import { TextField } from "@/components/controls/text-field";
import { FieldDetails } from "@/components/controls/field-details";
import { textLimits } from "@/domain/text-limits";

export function GiftFields({
  value,
  locked = false,
  simple = false,
  cash = false,
  productLink,
  nameInput,
  priceInput,
  photo,
}: {
  value?: {
    name: string;
    price: number | null;
    quantity: number;
    variant: string;
    url: string;
    description?: string;
    notes?: string;
  };
  locked?: boolean;
  simple?: boolean;
  cash?: boolean;
  productLink?: ReactNode;
  photo?: ReactNode;
  nameInput?: Pick<ComponentProps<"input">, "value" | "onChange">;
  priceInput?: Pick<ComponentProps<"input">, "value" | "onChange">;
}) {
  const details = renderDetails();
  function renderDetails() {
    return (
      <>
        <TextField
          label={simple ? "Size, colour or model (optional)" : "Variant"}
          hidden={cash}
          name="variant"
          maxLength={textLimits.giftVariant}
          defaultValue={value?.variant}
          readOnly={locked}
          disabled={cash}
        />
        {cash && <input type="hidden" name="variant" value="" />}

        <div className="field-grid">
          <TextField
            multiline
            label={
              simple
                ? cash
                  ? "What is it for? (optional)"
                  : "Gift description (optional)"
                : "Description"
            }
            name="description"
            maxLength={textLimits.giftDescription}
            defaultValue={value?.description}
            placeholder={
              simple
                ? cash
                  ? "Tell them what you’re saving for."
                  : "Describe the item so they can find the right one."
                : undefined
            }
          />
          <TextField
            multiline
            label={
              simple
                ? cash
                  ? "A note for the sender (optional)"
                  : "Buying preferences (optional)"
                : "Preference notes"
            }
            name="notes"
            maxLength={textLimits.giftNotes}
            defaultValue={value?.notes}
            placeholder={
              simple
                ? cash
                  ? "For example, please include your name with your gift."
                  : "For example, a similar brand is welcome, or pre-loved is fine."
                : undefined
            }
          />
        </div>
      </>
    );
  }
  const pricing = renderPricing();
  function renderPricing() {
    return (
      <>
        <div className="field-grid">
          <label>
            {cash
              ? "Savings goal (₱, optional)"
              : simple
                ? "Estimated price (₱, optional)"
                : "Price (₱)"}
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              required={!cash && !simple}
              defaultValue={
                !priceInput &&
                value &&
                value.price !== null &&
                (!cash || value.price)
                  ? value.price / 100
                  : undefined
              }
              {...priceInput}
              placeholder={cash ? "Any amount is appreciated" : undefined}
            />
          </label>
          {simple ? (
            <input type="hidden" name="quantity" value="1" />
          ) : (
            <label>
              Quantity
              <input
                name="quantity"
                type="number"
                min="1"
                max="100"
                defaultValue={value?.quantity ?? 1}
                readOnly={locked}
              />
            </label>
          )}
        </div>
        {simple && !cash && (
          <p className="subtle">
            Add a rough price, or leave it blank if you’re open to different
            options.
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <TextField
        label={simple ? (cash ? "Cash gift name" : "Gift name") : "Name"}
        name="name"
        maxLength={textLimits.giftName}
        required
        defaultValue={nameInput ? undefined : value?.name}
        {...nameInput}
        readOnly={locked}
        placeholder={
          cash
            ? "For example, Christmas cash gifts or a travel fund"
            : "For example, wireless headphones"
        }
      />
      {productLink}
      {photo ? (
        <div className="wishlist-photo-price">
          {photo}
          <div className="wishlist-price-field">{pricing}</div>
        </div>
      ) : (
        pricing
      )}
      {!productLink && (
        <TextField
          label={simple ? "Store link (optional)" : "Product link"}
          hidden={cash}
          maxLength={textLimits.productLink}
          name="url"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          data-product-link
          placeholder="shopee.ph/product/..."
          defaultValue={value?.url}
          readOnly={locked}
          disabled={cash}
        />
      )}
      {cash && <input type="hidden" name="url" value="" />}
      {simple ? (
        <FieldDetails
          label={
            cash
              ? "Add a note (optional)"
              : "Add size, colour or other details (optional)"
          }
        >
          {details}
        </FieldDetails>
      ) : (
        details
      )}
    </>
  );
}
