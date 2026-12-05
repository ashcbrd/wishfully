import { PageIntro } from "@/components/page-intro";
import { digest } from "@/server/credentials";
import { guestCookieName } from "@/server/guest-session";
import { cookies } from "next/headers";
import { service } from "@/server/service";
import { Form } from "../forms";
import { manageOwn } from "../actions";
export const dynamic = "force-dynamic";
export default async function Reservations() {
  const session = (await cookies()).get(guestCookieName())?.value;
  if (!session)
    return (
      <>
        <PageIntro
          eyebrow="THOUGHTFULLY CHOSEN"
          title="My reservations"
          icon="gift"
        />
        <p>
          No guest session in this browser. Open your saved management link if
          you reserved on another device.
        </p>
      </>
    );
  const c = service();
  const { data, error } = await c.rpc("read_own_reservations", {
    session_digest: digest(session),
  });
  if (error) return <p>Unable to load reservations. Please try again.</p>;
  return (
    <>
      <PageIntro
        eyebrow="THOUGHTFULLY CHOSEN"
        title="My reservations"
        icon="gift"
      />
      {data?.length === 0 && <p>No active reservation records.</p>}
      {data?.map(
        (r: { id: string; name: string; status: string; quantity: number }) => (
          <article key={r.id}>
            <h2>{r.name}</h2>
            <p>
              {r.status} · Quantity {r.quantity}
            </p>
            {r.status !== "canceled" && (
              <Form action={manageOwn.bind(null, r.id)} label="Confirm change">
                <label>
                  Action
                  <select name="state">
                    <option value="purchased">I purchased this gift</option>
                    <option value="reserved">Correct status to reserved</option>
                    <option value="canceled">Cancel reservation</option>
                  </select>
                </label>
              </Form>
            )}
          </article>
        ),
      )}
    </>
  );
}
