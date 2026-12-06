export function GiftFields({
  value,
  locked = false,
  simple = false,
  cash = false,
}: {
  value?: {
    name: string;
    price: number;
    quantity: number;
    variant: string;
    url: string;
    description?: string;
    notes?: string;
  };
  locked?: boolean;
  simple?: boolean;
  cash?: boolean;
}) {
  return (
    <>
      <label>
        {simple ? (cash ? "Cash gift name" : "Gift name") : "Name"}
        <input
          name="name"
          maxLength={150}
          required
          defaultValue={value?.name}
          readOnly={locked}
          placeholder={
            cash
              ? "For example, Christmas cash gifts or a travel fund"
              : "For example, wireless headphones"
          }
        />
      </label>
      <div className="field-grid">
        <label>
          {cash
            ? "Savings goal (₱, optional)"
            : simple
              ? "Price in pesos (₱)"
              : "Price (₱)"}
          <input
            name="price"
            type="number"
            step="0.01"
            min="0"
            required={!cash}
            defaultValue={
              value && (!cash || value.price) ? value.price / 100 : undefined
            }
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
        {cash ? (
          <input type="hidden" name="variant" value="" />
        ) : (
          <label>
            {simple ? "Size, colour or model (optional)" : "Variant"}
            <input
              name="variant"
              maxLength={200}
              defaultValue={value?.variant}
              readOnly={locked}
            />
          </label>
        )}
      </div>
      {cash ? (
        <input type="hidden" name="url" value="" />
      ) : (
        <label>
          {simple ? "Store link (optional)" : "Product link"}
          <input
            name="url"
            type="url"
            placeholder="https://"
            defaultValue={value?.url}
            readOnly={locked}
          />
        </label>
      )}
      <div className="field-grid">
        <label>
          {simple
            ? cash
              ? "What is it for? (optional)"
              : "About this gift (optional)"
            : "Description"}
          <textarea
            name="description"
            maxLength={1000}
            defaultValue={value?.description}
          />
        </label>
        <label>
          {simple ? "Anything else to know? (optional)" : "Preference notes"}
          <textarea name="notes" maxLength={500} defaultValue={value?.notes} />
        </label>
      </div>
    </>
  );
}
