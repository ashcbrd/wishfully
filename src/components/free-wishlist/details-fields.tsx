import { TextField } from "@/components/controls/text-field";
import { textLimits } from "@/domain/text-limits";

export function WishlistDetailsFields({
  value,
}: {
  value?: { title: string; message: string };
}) {
  return (
    <>
      <TextField
        label="Wishlist name"
        name="title"
        required
        maxLength={textLimits.wishlistTitle}
        defaultValue={value?.title}
        placeholder="For example, Mia’s Christmas wishes"
      />
      <TextField
        multiline
        label={
          <>
            A message for family and friends{" "}
            <span className="field-optional">(optional)</span>
          </>
        }
        name="message"
        maxLength={textLimits.wishlistMessage}
        rows={3}
        defaultValue={value?.message}
        placeholder="A few ideas for anyone who asks. Thank you for thinking of me."
      />
    </>
  );
}
