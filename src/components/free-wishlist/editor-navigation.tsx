export function WishlistEditorNavigation({
  atLimit,
  count,
  published,
}: {
  atLimit: boolean;
  count: number;
  published: boolean;
}) {
  return (
    <nav className="editor-actions" aria-label="Wishlist sections">
      <a href="#add-gift">{atLimit ? "Item limit" : "Add a gift"}</a>
      <a href="#wishlist-gift-editor">Your gifts ({count})</a>
      <a href="#wishlist-sharing">{published ? "Share" : "Publish"}</a>
    </nav>
  );
}
