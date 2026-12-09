"use client";

import { eventsEnabled } from "@/domain/launch";
import { Select } from "@/components/controls/select";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icons/icon";
import { ProductPhoto } from "./product-photo";
import { WishlistGiftCard, WishlistGiftGrid } from "../free-wishlist/gift-card";
import { PaymentDetails } from "../free-wishlist/cash-gift";
import { occasions, products, peso, type Occasion } from "./samples";

export type SampleView = {
  occasion: Occasion;
  view: "wishlist" | "invitation" | "invitation-wishlist";
};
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
    const modal = dialog.current;
    if (!modal) return;
    if (selection && !modal.open) {
      const top = window.scrollY;
      const left = window.scrollX;
      modal.showModal();
      // Native dialog autofocus can scroll a transformed sticky hero behind the modal.
      window.scrollTo({ top, left, behavior: "instant" });
    } else if (!selection) modal.close();
  }, [selection]);
  const event = occasions[selection?.occasion ?? "birthday"];
  const standalone = !eventsEnabled || selection?.view === "wishlist";
  return (
    <dialog
      ref={dialog}
      className="sample-dialog"
      aria-labelledby="sample-heading"
      // Update selection directly. A delayed native close event must not
      // clear a newer selection after the user has reopened the preview.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          onClose();
      }}
    >
      <button className="close" aria-label="Close sample" onClick={onClose}>
        <Icon name="close" />
      </button>
      {selection && (
        <div
          className={`modal-inner${standalone ? " wishlist-only" : selection.view === "invitation" ? " invitation-only" : ""}`}
        >
          {!standalone && (
            <aside className="modal-invite">
              <p className="eyebrow">SAMPLE INVITATION</p>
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
              {selection.view === "invitation" && (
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
          )}
          {(standalone || selection.view !== "invitation") && (
            <section className="wishlist-content">
              <p className="eyebrow">
                {standalone ? "FREE WISHLIST SAMPLE" : "EVENT WISHLIST"}
              </p>
              <h2 id={standalone ? "sample-heading" : undefined}>
                {standalone ? event.wishlistTitle : "Choose a gift."}
              </h2>
              <p>
                {standalone
                  ? selection.occasion === "christmas"
                    ? "For anyone asking what I’d like this Christmas, here are a few ideas. No pressure, and thank you for thinking of me."
                    : "A few gift ideas for anyone who asks. Thank you for thinking of me."
                  : "If you’d like to bring a gift, reserve one to let other guests know you plan to buy it."}
              </p>
              {!standalone && (
                <div className="budget-label wf-field">
                  Gift budget
                  <Select
                    value={budget}
                    onValueChange={setBudget}
                    label={"Gift budget"}
                    options={[
                      { value: "all", label: "All gifts" },
                      { value: "1000", label: "Under ₱1,000" },
                    ]}
                  />
                </div>
              )}
              {standalone && (
                <WishlistGiftGrid>
                  {event.gifts.map((id) => (
                    <WishlistGiftCard
                      key={id}
                      sample
                      item={{
                        name: products[id].name,
                        kind: "item",
                        price: products[id].price * 100,
                        description: "",
                        notes: "",
                        variant: "",
                        url: "",
                      }}
                      image={<ProductPhoto product={id} size={400} />}
                    />
                  ))}
                  {!eventsEnabled && (
                    <WishlistGiftCard
                      sample
                      item={{
                        name: "A travel fund",
                        kind: "cash",
                        price: 0,
                        description:
                          "For my next adventure. Any amount is appreciated.",
                        notes: "",
                        variant: "",
                        url: "",
                      }}
                    >
                      <div className="sample-cash-gift">
                        <PaymentDetails
                          sample
                          method={{
                            provider: "Example wallet or bank",
                            recipient: "Sample recipient",
                            account: "SAMPLE ONLY. NOT AN ACCOUNT.",
                            qr: {
                              image: "/samples/payment-qr-demo.png",
                              download: "/samples/payment-qr-demo.png",
                            },
                          }}
                        />
                      </div>
                    </WishlistGiftCard>
                  )}
                </WishlistGiftGrid>
              )}
              {!standalone &&
                event.gifts
                  .filter(
                    (id) =>
                      standalone ||
                      budget === "all" ||
                      products[id].price < Number(budget),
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
                        {!standalone && (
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
                        )}
                      </article>
                    );
                  })}
              {standalone ? (
                <>
                  <p className="demo-note">
                    Sample wishlist with example prices. Gifts cannot be
                    reserved, so more than one person may choose the same item.
                  </p>
                  <Link className="text-button" href="/wishlists/new">
                    Create my free wishlist
                  </Link>
                </>
              ) : (
                <>
                  <p className="privacy-note">
                    The host’s dashboard does not show who reserved a gift.
                  </p>
                  <p>
                    A reservation does not buy the gift. You still purchase it
                    from the store and can cancel your reservation if plans
                    change.
                  </p>
                  <p className="demo-note">
                    Sample only. Reservations and RSVP responses reset when you
                    reload.
                  </p>
                </>
              )}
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
