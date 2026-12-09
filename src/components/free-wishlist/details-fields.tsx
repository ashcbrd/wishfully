import { TextField } from "@/components/controls/text-field";
import { textLimits } from "@/domain/text-limits";
import { FieldDetails } from "@/components/controls/field-details";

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
      <FieldDetails
        label="Add a message (optional)"
        defaultOpen={Boolean(value?.message)}
      >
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
      </FieldDetails>
    </>
  );
}
