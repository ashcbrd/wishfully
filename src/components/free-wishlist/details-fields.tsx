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
          placeholder="Mia’s Christmas wishes"
        />
      </label>
      <label>
        Message for people viewing your wishlist (optional)
        <textarea
          name="message"
          maxLength={1000}
          defaultValue={value?.message}
          placeholder="A few ideas for anyone who asks. Thank you for thinking of me."
        />
      </label>
    </>
  );
}
