import { PageIntro } from "@/components/page-intro";
import { host } from "@/lib/supabase";
import { service } from "@/server/service";
import { Form } from "@/app/forms";
import { verifyPayment } from "@/app/events/premium-actions";
export const dynamic = "force-dynamic";
export default async function PaymentResult() {
  const { user } = await host();
  const { data: payments } = await service()
    .from("payments")
    .select("id,status,amount,event_id,redirect_url,created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);
  return (
    <>
      <PageIntro
        eyebrow="YOUR EVENT PASSES"
        title="Your event payments"
        icon="calendar"
      />
      <p>
        A redirect from checkout does not confirm payment. Verification uses the
        payment provider’s server.
      </p>
      {!payments?.length && (
        <section className="empty-state">
          <h2>No payments yet.</h2>
          <p>Your event pass purchases will appear here.</p>
        </section>
      )}
      {payments?.map((p) => (
        <article key={p.id}>
          <p>
            ₱{p.amount / 100} · {p.status}
          </p>
          {p.status === "pending" &&
            p.redirect_url &&
            new Date().getTime() - new Date(p.created_at).getTime() <
              3600000 && (
              <p>
                <a href={p.redirect_url}>Resume secure checkout</a>
              </p>
            )}
          <Form
            action={verifyPayment.bind(null, p.id)}
            label="Check payment status"
          />
          <a href={"/events/" + p.event_id}>Open event</a>
        </article>
      ))}
    </>
  );
}
