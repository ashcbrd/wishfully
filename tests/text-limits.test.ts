import { expect, it } from "vitest";
import {
  freeGiftInput,
  freeWishlistInput,
  paymentMethodInput,
} from "../src/domain/free-wishlist";
import {
  textLength,
  textLengthError,
  textLimits,
} from "../src/domain/text-limits";
import {
  defaultStoryText,
  isStoryTextValid,
  storyTextLimits,
} from "../src/domain/story-designs";

const gift = { name: "Gift", price: "100", quantity: 1, variant: "", url: "" };
const payment = {
  provider: "Bank",
  recipient: "Recipient",
  account: "",
  visibility: "on",
};
const cases = [
  {
    schema: freeWishlistInput,
    base: { title: "Wishlist" },
    field: "display_name",
    maximum: textLimits.displayName,
  },
  {
    schema: freeWishlistInput,
    base: { title: "Wishlist" },
    field: "title",
    maximum: textLimits.wishlistTitle,
  },
  {
    schema: freeWishlistInput,
    base: { title: "Wishlist" },
    field: "message",
    maximum: textLimits.wishlistMessage,
  },
  ...(
    [
      ["name", textLimits.giftName],
      ["variant", textLimits.giftVariant],
      ["description", textLimits.giftDescription],
      ["notes", textLimits.giftNotes],
    ] as const
  ).map(([field, maximum]) => ({
    schema: freeGiftInput,
    base: gift,
    field,
    maximum,
  })),
  ...(
    [
      ["provider", textLimits.paymentProvider],
      ["recipient", textLimits.paymentRecipient],
      ["account", textLimits.paymentAccount],
    ] as const
  ).map(([field, maximum]) => ({
    schema: paymentMethodInput,
    base: payment,
    field,
    maximum,
  })),
];

it.each(cases)(
  "enforces the $field boundary on the server and trims outer whitespace",
  ({ schema, base, field, maximum }) => {
    const value = "a".repeat(maximum);
    expect(schema.safeParse({ ...base, [field]: `  ${value}  ` }).success).toBe(
      true,
    );
    expect(schema.safeParse({ ...base, [field]: value + "a" }).success).toBe(
      false,
    );
    expect(textLengthError(value, maximum)).toBe("");
    expect(textLengthError(value + "a", maximum)).not.toBe("");
  },
);

it("rejects blank required text and keeps Unicode counting consistent with server validation", () => {
  expect(freeWishlistInput.safeParse({ title: " \n\t " }).success).toBe(false);
  expect(textLengthError(" \n\t ", 120, true)).toBe("cannot be blank.");
  expect(textLength("  🎁  ")).toBe(1);
  expect(freeWishlistInput.safeParse({ title: "🎁".repeat(120) }).success).toBe(
    true,
  );
  expect(freeWishlistInput.safeParse({ title: "🎁".repeat(121) }).success).toBe(
    false,
  );
});

it("checks store-link length after adding HTTPS", () => {
  const link =
    "shop.example/" +
    "a".repeat(textLimits.productLink - "https://shop.example/".length);
  expect(freeGiftInput.safeParse({ ...gift, url: link }).success).toBe(true);
  expect(freeGiftInput.safeParse({ ...gift, url: link + "a" }).success).toBe(
    false,
  );
});

it.each(Object.keys(storyTextLimits) as (keyof typeof storyTextLimits)[])(
  "rejects an overlong Story %s without truncating it",
  (field) => {
    const maximum = storyTextLimits[field];
    const text = { ...defaultStoryText, [field]: "a".repeat(maximum) };
    expect(isStoryTextValid(text)).toBe(true);
    text[field] += "a";
    expect(isStoryTextValid(text)).toBe(false);
    expect(text[field]).toHaveLength(maximum + 1);
    text[field] = " ";
    expect(isStoryTextValid(text)).toBe(true);
  },
);
