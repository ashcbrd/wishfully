"use client";

import { eventsEnabled } from "@/domain/launch";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChoiceTabs } from "../choice-tabs";
import { Icon } from "../icons/icon";
import { occasions, products, peso } from "./samples";
import type { SampleView } from "./sample-dialog";
import styles from "./ways-to-use.module.css";

export function WaysToUse({
  onPreview,
}: {
  onPreview: (sample: SampleView) => void;
}) {
  const [withWishlist, setWithWishlist] = useState(true);
  const event = occasions.birthday;
  const wishlistOccasion = eventsEnabled ? "birthday" : "christmas";
  const gift = products.headphones;

  return (
    <section
      className="ways-section"
      id="gift-types"
      aria-labelledby="ways-title"
    >
      <div className="section-heading" data-reveal>
        <p className="eyebrow">
          {eventsEnabled ? "TWO WAYS TO USE WISHFULLY" : "TWO KINDS OF WISHES"}
        </p>
        <h2 id="ways-title">
          {eventsEnabled ? "A wishlist on its own." : "Something to unwrap."}
          <br />
          {eventsEnabled
            ? "Or with an invitation."
            : "Or something to save for."}
        </h2>
        <p>
          {eventsEnabled
            ? "Share gift ideas with family and friends, or bring everyone together with an invitation."
            : "Gift ideas and optional cash gifts belong on the same list. Give loved ones a choice that works for them."}
        </p>
      </div>
      <div className={styles.grid}>
        <article
          className={styles.way}
          data-reveal
          aria-labelledby="wishlist-way-title"
        >
          <div className={`${styles.scene} ${styles.wishlistScene}`}>
            <span className={styles.sampleLabel}>GIFT IDEAS</span>
            <span className={styles.sampleMark}>Sample</span>
            <div className={styles.wishlistStack} data-motion-part>
              <button
                className={styles.wishlistSheet}
                onClick={() =>
                  onPreview({ occasion: wishlistOccasion, view: "wishlist" })
                }
                aria-label={
                  "Preview " + occasions[wishlistOccasion].wishlistTitle
                }
              >
                <span className={styles.overline}>
                  {eventsEnabled ? "SOFIA’S BIRTHDAY" : "SOFIA’S CHRISTMAS"}
                </span>
                <strong className={styles.wishlistTitle}>
                  A few things
                  <br />
                  I’d love.
                </strong>
                <Image
                  src={gift.image}
                  width={280}
                  height={220}
                  sizes="(max-width: 500px) 180px, 260px"
                  alt={gift.name}
                  className={styles.productPhoto}
                />
                <span className={styles.giftCaption}>
                  <span>{gift.name}</span>
                  <strong>{peso(gift.price)}</strong>
                </span>
                <span className={styles.paperAction}>
                  Preview wishlist <Icon name="arrow" />
                </span>
              </button>
            </div>
            <Image
              className={styles.linkArt}
              data-motion-part
              src="/artwork/link.webp"
              width={150}
              height={150}
              alt=""
              aria-hidden="true"
            />
          </div>
          <div className={styles.copy}>
            <span className={styles.number} aria-hidden="true">
              01
            </span>
            <div>
              <h3 id="wishlist-way-title">
                {eventsEnabled
                  ? "Just the wishlist."
                  : "Help them find the right one."}
              </h3>
              <p>
                Show the exact item, size or colour you have in mind. Add a
                photo and store link to help someone find it.
              </p>
              <Link className={styles.action} href="/wishlists/new">
                Create my free wishlist <Icon name="arrow" />
              </Link>
            </div>
          </div>
        </article>
        {eventsEnabled ? (
          <article
            className={styles.way}
            data-reveal
            aria-labelledby="invitation-way-title"
          >
            <div className={`${styles.scene} ${styles.invitationScene}`}>
              <span className={styles.sampleLabel}>
                A REASON TO GET TOGETHER
              </span>
              <span className={styles.sampleMark}>Sample</span>
              <ChoiceTabs
                label="Sample invitation type"
                options={[
                  { value: "invitation", label: "Invitation only" },
                  { value: "wishlist", label: "With a wishlist" },
                ]}
                value={withWishlist ? "wishlist" : "invitation"}
                onChange={(value) => setWithWishlist(value === "wishlist")}
              >
                <div className={styles.invitationStack} data-motion-part>
                  <button
                    className={styles.invitationSheet}
                    onClick={() =>
                      onPreview({
                        occasion: "birthday",
                        view: withWishlist
                          ? "invitation-wishlist"
                          : "invitation",
                      })
                    }
                    aria-label="Preview this invitation"
                  >
                    <span className={styles.overline}>YOU’RE INVITED</span>
                    <strong className={styles.invitationTitle}>
                      {event.title}
                      <span className={styles.invitationDot} aria-hidden="true">
                        .
                      </span>
                    </strong>
                    <span className={styles.eventDetails}>
                      {event.date}
                      <br />
                      {event.location}
                    </span>
                    <span className={styles.inviteContents}>
                      {withWishlist
                        ? "Event details, RSVP + gift ideas"
                        : "Event details + RSVP. No wishlist."}
                    </span>
                    <span className={styles.paperAction}>
                      Preview invitation <Icon name="arrow" />
                    </span>
                  </button>
                </div>
              </ChoiceTabs>
              <Image
                className={styles.envelopeArt}
                data-motion-part
                src="/artwork/envelope.webp"
                width={220}
                height={220}
                sizes="(max-width: 500px) 100px, 180px"
                alt=""
                aria-hidden="true"
              />
            </div>
            <div className={styles.copy}>
              <span className={styles.number} aria-hidden="true">
                02
              </span>
              <div>
                <h3 id="invitation-way-title">Make it an occasion.</h3>
                <p>
                  Send event details and collect RSVPs. Include a wishlist for
                  selected guests, or send just the invitation. Only the host
                  signs in.
                </p>
                <Link className={styles.action} href="/new">
                  Create an invitation <Icon name="arrow" />
                </Link>
              </div>
            </div>
          </article>
        ) : (
          <article
            className={styles.way}
            data-reveal
            aria-labelledby="cash-way-title"
          >
            <div className={`${styles.scene} ${styles.invitationScene}`}>
              <span className={styles.sampleLabel}>A CASH GIFT</span>
              <span className={styles.sampleMark}>Sample</span>
              <div className={styles.invitationStack} data-motion-part>
                <button
                  className={`${styles.invitationSheet} ${styles.cashSheet}`}
                  onClick={() =>
                    onPreview({ occasion: wishlistOccasion, view: "wishlist" })
                  }
                  aria-label="Preview a wishlist with cash gifts"
                >
                  <span className={styles.overline}>MY NEXT ADVENTURE</span>
                  <strong className={styles.invitationTitle}>
                    A travel
                    <br />
                    fund<span className={styles.invitationDot}>.</span>
                  </strong>
                  <span className={styles.eventDetails}>
                    Any amount is appreciated.
                  </span>
                  <span className={styles.inviteContents}>
                    Your wallet or bank details and payment QR.
                  </span>
                  <span className={styles.paperAction}>
                    Preview wishlist <Icon name="arrow" />
                  </span>
                </button>
              </div>
              <Image
                className={styles.envelopeArt}
                data-motion-part
                src="/artwork/envelope.webp"
                width={220}
                height={220}
                sizes="(max-width: 500px) 100px, 180px"
                alt=""
                aria-hidden="true"
              />
            </div>
            <div className={styles.copy}>
              <span className={styles.number} aria-hidden="true">
                02
              </span>
              <div>
                <h3 id="cash-way-title">Include a cash-gift option.</h3>
                <p>
                  Prefer a cash gift? Include your wallet or bank’s receiving
                  details. People send their gift through their own payment app.
                </p>
                <Link className={styles.action} href="/wishlists/new">
                  Create my free wishlist <Icon name="arrow" />
                </Link>
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
