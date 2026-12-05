"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icons/icon";
import { ProductPhoto } from "./product-photo";
import { occasions, products, peso, type Occasion } from "./samples";

type SampleView = { occasion: Occasion; wishlist: boolean };
export function SampleDialog({
  selection,
  onClose,
}: {
  selection: SampleView | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reserved, setReserved] = useState<Set<string>>(() => new Set());
  const [attending, setAttending] = useState<Set<Occasion>>(() => new Set());
  const [budget, setBudget] = useState("all");
  const [feedback, setFeedback] = useState<{
    selection: SampleView | null;
    message: string;
  } | null>(null);
  function announce(message: string) {
    setFeedback({ selection, message });
  }
  useEffect(() => {
    if (selection) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selection]);
  const event = occasions[selection?.occasion ?? "birthday"];
  return (
    <dialog
      ref={dialog}
      className="sample-dialog"
      aria-labelledby="sample-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          e.currentTarget.close();
      }}
    >
      <button
        className="close"
        aria-label="Close sample"
        onClick={() => dialog.current?.close()}
      >
        <Icon name="close" />
      </button>
      {selection && (
        <div
          className={`modal-inner${selection.wishlist ? "" : " invitation-only"}`}
        >
          <aside className="modal-invite">
            <p className="eyebrow">YOU’RE INVITED</p>
            <span className="large-monogram">{event.monogram}</span>
            <h2 id="sample-heading">{event.title}</h2>
            <p>{event.note}</p>
            <p className="modal-date">
              {event.date} · {event.location}
            </p>
            <div className="rsvp">
              <span>Can you make it?</span>
              <button
                aria-pressed={attending.has(selection.occasion)}
                onClick={() => {
                  const occasion = selection.occasion;
                  setAttending((previous) => {
                    const next = new Set(previous);
                    if (next.has(occasion)) next.delete(occasion);
                    else next.add(occasion);
                    return next;
                  });
                  announce(
                    attending.has(occasion)
                      ? "Your sample RSVP has been cleared."
                      : "Your sample RSVP is set to attending.",
                  );
                }}
              >
                {attending.has(selection.occasion)
                  ? "Attending · Undo"
                  : "I’ll be there"}
              </button>
            </div>
            {!selection.wishlist && (
              <>
                <p className="demo-note">
                  Sample invitation only. Your RSVP resets when you reload.
                </p>
                <Link className="text-button" href="/new">
                  Create an invitation
                </Link>
              </>
            )}
          </aside>
          {selection.wishlist && (
            <section className="wishlist-content">
              <p className="eyebrow">A FEW GIFT IDEAS</p>
              <h2>
                Something
                <br />
                they’ll love.
              </h2>
              <p>
                Being there is what matters most. If you’d like to bring a gift,
                choose something from their wishlist.
              </p>
              <label className="budget-label">
                Gift budget
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                >
                  <option value="all">All gifts</option>
                  <option value="1000">Under ₱1,000</option>
                </select>
              </label>
              {event.gifts
                .filter(
                  (id) =>
                    budget === "all" || products[id].price < Number(budget),
                )
                .map((id) => {
                  const key = `${selection.occasion}:${id}`;
                  const claimed = reserved.has(key);
                  return (
                    <article className="gift-row" key={id}>
                      <ProductPhoto product={id} />
                      <div>
                        <h3>{products[id].name}</h3>
                        <p>{peso(products[id].price)}</p>
                      </div>
                      <button
                        className="reserve"
                        aria-pressed={claimed}
                        aria-label={`${claimed ? "Cancel reservation for" : "Reserve"} ${products[id].name}`}
                        onClick={() => {
                          setReserved((previous) => {
                            const next = new Set(previous);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            return next;
                          });
                          announce(
                            claimed
                              ? "Reservation cancelled. The gift is available again."
                              : "Sample gift reserved. Nothing has been purchased.",
                          );
                        }}
                      >
                        {claimed ? "Cancel" : "Reserve gift"}
                      </button>
                    </article>
                  );
                })}
              <p className="privacy-note">
                Guest names stay private in the host’s dashboard.
              </p>
              <p>
                Reserving a gift does not purchase it. You can cancel your
                reservation anytime.
              </p>
              <p className="demo-note">
                Sample only. Reservations and RSVP responses reset when you
                reload.
              </p>
            </section>
          )}
        </div>
      )}
      <p className="sample-feedback" role="status">
        {feedback?.selection === selection ? feedback.message : ""}
      </p>
    </dialog>
  );
}
