import { DateTimeField } from "@/components/controls/date-time";
type Values = {
  title?: string;
  starts_at?: string;
  location?: string;
  message?: string;
  motif?: string;
  minimum?: number;
  maximum?: number;
  host_contact?: string;
  children_welcome?: boolean;
  has_wishlist?: boolean;
};
export function EventFields({ value = {} }: { value?: Values }) {
  const time = value.starts_at
    ? new Date(new Date(value.starts_at).getTime() + 8 * 3600000)
        .toISOString()
        .slice(0, 16)
    : "";
  return (
    <>
      <fieldset className="form-section">
        <legend>The occasion</legend>
        <p className="subtle">The who, where and when of your celebration.</p>
        <label>
          Title
          <input
            name="title"
            required
            maxLength={120}
            placeholder="Sofia’s birthday celebration"
            defaultValue={value.title}
          />
        </label>
        <div className="field-grid">
          <div className="wf-field">
            Date and time (Philippines)
            <DateTimeField
              name="starts_at"
              required
              defaultValue={time}
              label={"Date and time (Philippines)"}
            />
          </div>
          <label>
            Location
            <input
              name="location"
              required
              maxLength={500}
              defaultValue={value.location}
            />
          </label>
        </div>
        <label>
          Invitation message
          <textarea
            name="message"
            maxLength={2000}
            defaultValue={value.message}
          />
        </label>
      </fieldset>
      <fieldset className="form-section">
        <legend>A warm welcome</legend>
        <p className="subtle">Help your guests feel ready for the day.</p>
        <div className="field-grid">
          <label>
            Motif or dress code
            <input name="motif" maxLength={200} defaultValue={value.motif} />
          </label>
          <label>
            Contact instructions for guests
            <input
              name="host_contact"
              maxLength={300}
              defaultValue={value.host_contact}
              placeholder="How guests can contact you"
            />
          </label>
        </div>
        <label>
          <input
            name="children_welcome"
            type="checkbox"
            defaultChecked={value.children_welcome ?? true}
          />
          Children are welcome within the party limit
        </label>
      </fieldset>
      <fieldset className="form-section">
        <legend>A few gift ideas</legend>
        <label>
          <input
            name="has_wishlist"
            type="checkbox"
            defaultChecked={value.has_wishlist ?? true}
          />{" "}
          Add a wishlist to this event
        </label>
        <p className="subtle">
          With a wishlist, you get two links: Invitation only and Invitation +
          wishlist. Share each with the guests you choose. Leave this off for an
          invitation without gifts.
        </p>
        <div className="row">
          <label>
            Minimum gift price (₱)
            <input
              name="minimum"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(value.minimum ?? 0) / 100}
            />
          </label>
          <label>
            Maximum gift price (₱)
            <input
              name="maximum"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(value.maximum ?? 500000) / 100}
            />
          </label>
        </div>
      </fieldset>
    </>
  );
}
