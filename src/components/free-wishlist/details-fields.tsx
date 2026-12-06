export function WishlistDetailsFields({
  value,
}: {
  value?: { title: string; message: string };
}) {
  return (
    <>
      <label>
        Wishlist name
        <input
          name="title"
          required
          maxLength={120}
          defaultValue={value?.title}
          placeholder="For example, Mia’s Christmas wishes"
        />
      </label>
      <label>
        A message for family and friends{" "}
        <span className="field-optional">(optional)</span>
        <textarea
          name="message"
          maxLength={1000}
          rows={3}
          defaultValue={value?.message}
          placeholder="A few ideas for anyone who asks. Thank you for thinking of me."
        />
      </label>
    </>
  );
}
