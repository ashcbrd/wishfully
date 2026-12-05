"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { BrandSymbol } from "../icons/brand-symbol";
import { Icon } from "../icons/icon";
import { ChoiceTabs } from "../choice-tabs";
import { Celebration } from "./celebration";
import { CelebrationArt } from "./celebration-art";
import { RevealLines } from "./reveal-lines";
import { ProductPhoto } from "./product-photo";
import { SampleDialog, type SampleView } from "./sample-dialog";
import { useLandingMotion, useReducedMotion } from "./motion";
import { occasions, products, scenes, peso } from "./samples";
import styles from "./home.module.css";

const questions = [
  [
    "What’s the difference between a free wishlist and an event wishlist?",
    "A free wishlist is a page of gift ideas and store links. You can create one without an account. It has no gift reservations. An event wishlist is part of an invitation. Guests can reserve a gift to let others know they plan to buy it.",
  ],
  [
    "Do I or my guests need an account?",
    "You do not need an account to create a free wishlist. To save and publish an event, the host needs to sign in. Guests can view wishlists, reply to invitations and reserve gifts on event wishlists without an account.",
  ],
  [
    "Can I send an invitation without a wishlist?",
    "Yes. Create an invitation with just your event details and RSVP. If you add an event wishlist, you get two invitation links: one with the wishlist and one without. Send each version to the guests you choose.",
  ],
  [
    "Who can see my wishlist?",
    "Anyone with your shared wishlist link or QR code can open it and forward it. For an event, the invitation-only link does not include your gifts. Share the invitation with the wishlist only with the people you want to see it.",
  ],
  [
    "Will I see who reserved a gift?",
    "Your host dashboard does not show gift reservations or who made them. The guest wishlist shows which gifts are available, so you can still see availability if you open that shared link. Free wishlists do not track reservations.",
  ],
  [
    "How long will my page stay online?",
    "Free wishlists stay online for 30 days from creation. Free event invitations stay online for 30 days from their first publication. Editing does not restart either period.",
  ],
  [
    "Can people buy gifts on Wishfully?",
    "No. Store links take people to the retailer to buy a gift. Reserving a gift on an event wishlist only tells other guests that someone plans to buy it. A reservation is not a purchase or proof of purchase.",
  ],
] as const;

export function HomeHero() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);
  const [celebrationFocused, setCelebrationFocused] = useState(false);
  const [withWishlist, setWithWishlist] = useState(true);
  const [sample, setSample] = useState<SampleView | null>(null);
  useLandingMotion(root, stage, reduced);
  const scene = scenes[active];
  const event = occasions.birthday;
  const explore = () =>
    setSample({ occasion: "birthday", view: "invitation-wishlist" });
  return (
    <div
      ref={root}
      className={styles.root}
      data-reduced={reduced}
      data-paused={paused || sample !== null}
    >
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          wishfully<span>.</span>
        </Link>
        <nav className="center-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#occasions">Occasions</a>
          <a href="#questions">FAQs</a>
        </nav>
        <div className="header-actions">
          <Link href="/login">Sign in</Link>
          <Link className="button small" href="/wishlists/new">
            Create a wishlist
          </Link>
        </div>
      </header>
      <main id="main">
        <section
          ref={stage}
          className="hero-scroll"
          aria-labelledby="hero-title"
        >
          <div className="hero-pin">
            <div className="hero-copy">
              <p className="eyebrow">WISHLISTS AND EVENT INVITATIONS</p>
              <h1 id="hero-title">
                <span>The gifts you’d love.</span>
                <span>One wishlist to share.</span>
              </h1>
              <p className="hero-description">
                Add gift ideas and store links. Share by link or QR code. For
                events, create invitations and see who’s coming.
              </p>
              <div className="hero-actions">
                <Link className="button accent" href="/wishlists/new">
                  Create a free wishlist
                </Link>
                <Link className="button outline" href="/new">
                  Create an invitation
                </Link>
              </div>
              <p className="guest-note">
                No account needed for a wishlist. Sign in to publish an event.
              </p>
            </div>
            <div className="card-stack">
              <div className="stack-layer layer-yellow" />
              <div className="stack-layer layer-pink" />
              <div className="art-panel">
                <CelebrationArt />
                <div className="art-caption">
                  <p>
                    See what your
                    <br />
                    guests will see.
                  </p>
                  <button className="button light" onClick={explore}>
                    Preview an invitation
                  </button>
                </div>
                <button
                  className="motion-control"
                  onClick={() => setPaused(!paused)}
                  aria-label={
                    paused
                      ? "Play floating animation"
                      : "Pause floating animation"
                  }
                  aria-pressed={paused}
                  disabled={reduced}
                >
                  <Icon name={paused || reduced ? "play" : "pause"} />
                </button>
                <span className="art-panel-label">
                  INVITATIONS, GIFT IDEAS AND GUEST REPLIES
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="ways-section"
          id="how-it-works"
          aria-labelledby="ways-title"
        >
          <div className="section-heading" data-reveal>
            <p className="eyebrow">TWO WAYS TO USE WISHFULLY</p>
            <h2 id="ways-title">
              A wishlist on its own.
              <br />
              Or with an invitation.
            </h2>
            <p>
              Share gift ideas with family and friends, or create an event with
              invitations, guest replies and an optional wishlist.
            </p>
          </div>
          <div className="ways-grid">
            <article className="wishlist-demo" data-reveal>
              <div className="demo-heading">
                <Icon name="gift" />
                <span>Free wishlist</span>
                <span className="sample-tag">Sample</span>
              </div>
              <div className="wishlist-demo-body">
                <div className="wish-title">
                  <span className="wish-avatar">S.</span>
                  <div>
                    <h3>Sofia’s birthday wishes</h3>
                    <p>A few things I’d love.</p>
                  </div>
                </div>
                <div className="demo-products">
                  {(["headphones", "cup"] as const).map((id) => (
                    <button
                      key={id}
                      data-motion-part
                      onClick={() =>
                        setSample({ occasion: "birthday", view: "wishlist" })
                      }
                      aria-label={`Preview free wishlist with ${products[id].name}`}
                    >
                      <ProductPhoto product={id} />
                      <span>{products[id].name}</span>
                      <strong>{peso(products[id].price)}</strong>
                    </button>
                  ))}
                </div>
                <div className="share-strip" data-motion-part>
                  <Icon name="link" />
                  <span>Share by link or QR code.</span>
                </div>
              </div>
              <div className="demo-footer">
                <p>
                  Add gifts, prices, photos and store links. Anyone with your
                  link can browse. No account or gift reservations.
                </p>
                <Link href="/wishlists/new">Create a free wishlist</Link>
              </div>
            </article>
            <article className="invitation-demo" data-reveal>
              <div className="demo-heading">
                <Icon name="envelope" />
                <span>Event invitation</span>
              </div>
              <ChoiceTabs
                label="Sample invitation type"
                options={[
                  { value: "invitation", label: "Invitation only" },
                  { value: "wishlist", label: "With a wishlist" },
                ]}
                value={withWishlist ? "wishlist" : "invitation"}
                onChange={(value) => setWithWishlist(value === "wishlist")}
              >
                <div
                  className="little-invitation"
                  data-motion-part
                  key={String(withWishlist)}
                >
                  <span className="eyebrow">YOU’RE INVITED</span>
                  <span className="invite-monogram" aria-hidden="true">
                    {event.monogram}
                  </span>
                  <h3>{event.title}</h3>
                  <p>
                    {event.date}
                    <br />
                    {event.location}
                  </p>
                  <span className="invite-detail">
                    {withWishlist
                      ? "Event details, RSVP and gift ideas."
                      : "Event details and RSVP. No wishlist."}
                  </span>
                  <button
                    className="button small"
                    onClick={() =>
                      setSample({
                        occasion: "birthday",
                        view: withWishlist
                          ? "invitation-wishlist"
                          : "invitation",
                      })
                    }
                  >
                    Preview this invitation
                  </button>
                </div>
              </ChoiceTabs>
              <div className="demo-footer">
                <p>
                  Send event details and collect RSVPs. Add a wishlist for
                  guests to reserve gifts, or send an invitation without one.
                  The host signs in. Guests do not.
                </p>
                <Link href="/new">Create an invitation</Link>
              </div>
            </article>
          </div>
        </section>

        <section
          className="joy-section section-wrap"
          aria-labelledby="joy-title"
        >
          <div className="joy-heading" data-reveal>
            <Image
              className="joy-envelope"
              data-motion-part
              src="/celebration/envelope.webp"
              alt=""
              width={140}
              height={140}
            />
            <h2 id="joy-title">
              <RevealLines>
                <span>Gift ideas, details</span>
                <span className="accent-line">and a link to share.</span>
              </RevealLines>
            </h2>
            <Image
              className="joy-heart"
              data-motion-part
              src="/celebration/heart.webp"
              alt=""
              width={150}
              height={150}
            />
          </div>
          <div className="steps">
            <article className="step step-yellow" data-reveal>
              <p className="eyebrow">YOUR GIFT IDEAS</p>
              <h3>
                Add the gifts
                <br />
                you’d love.
              </h3>
              <p>
                Save gift names, prices, photos and store links. Include the
                size or colour so people know what to look for.
              </p>
              <div className="step-art" data-motion-part>
                <Image
                  src="/celebration/gift.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href="/wishlists/new">Create a free wishlist</Link>
            </article>
            <article className="step step-pink" data-reveal>
              <p className="eyebrow">PLANNING AN EVENT?</p>
              <h3>
                Invite guests.
                <br />
                See who’s coming.
              </h3>
              <p>
                Share the date, location and dress code. Guests can tell you if
                they’re coming without creating an account.
              </p>
              <div className="step-art" data-motion-part>
                <Image
                  src="/celebration/envelope.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href="/new">Create an invitation</Link>
            </article>
            <article className="step step-wine" data-reveal>
              <p className="eyebrow">READY TO SHARE</p>
              <h3>
                Share a link.
                <br />
                Or a QR code.
              </h3>
              <p>
                Send your wishlist link in a message. Put its QR code on an
                invitation, Facebook Story or Instagram Story.
              </p>
              <div
                className="step-art link-art"
                data-motion-part
                aria-hidden="true"
              >
                <BrandSymbol name="link" size={160} />
                <span>One link to your gift ideas.</span>
              </div>
              <button
                onClick={() =>
                  setSample({ occasion: "birthday", view: "wishlist" })
                }
              >
                Preview a free wishlist
              </button>
            </article>
          </div>
        </section>

        <section
          className="facts-section section-wrap"
          aria-label="Simple by design"
        >
          <p className="big-statement" data-reveal>
            <RevealLines>
              <span>Help them choose</span>
              <span>
                something{" "}
                <span className="inline-heart">
                  <Image
                    src="/celebration/heart.webp"
                    alt=""
                    width={80}
                    height={80}
                  />
                </span>{" "}
                you’ll love.
              </span>
            </RevealLines>
          </p>
          <div className="fact" data-reveal>
            <div className="fact-art pink" data-motion-part>
              <BrandSymbol name="link" size={112} />
            </div>
            <p className="fact-number" data-motion-part>
              <span className="fact-sticker">YOUR WISHLIST</span>1
              <span> link</span>
            </p>
            <div className="fact-copy" data-motion-part>
              <h3>All your gift ideas in one place.</h3>
              <p>
                Share one wishlist link instead of sending separate photos and
                product links. You can download a QR code too.
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art yellow" data-motion-part>
              <BrandSymbol name="envelope" size={112} />
            </div>
            <p className="fact-number" data-motion-part>
              <span className="fact-sticker pink-sticker">FOR GUESTS</span>0
              <span> sign-ups</span>
            </p>
            <div className="fact-copy" data-motion-part>
              <h3>Guests do not need an account.</h3>
              <p>
                Friends and family can open your link without signing in. Event
                guests can also RSVP and reserve gifts.
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art wine" data-motion-part>
              <BrandSymbol name="calendar" size={112} />
            </div>
            <p className="fact-number" data-motion-part aria-label="30 days">
              <span className="fact-sticker">FREE PAGES</span>
              <span aria-hidden="true" data-count="30">
                30
              </span>
              <span aria-hidden="true"> days</span>
            </p>
            <div className="fact-copy" data-motion-part>
              <h3>Your free page stays online for 30 days.</h3>
              <p>
                The countdown starts when you create a free wishlist or first
                publish an event invitation.
              </p>
            </div>
          </div>
        </section>

        <section
          className="occasion-section section-wrap"
          id="occasions"
          onFocusCapture={() => setCelebrationFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setCelebrationFocused(false);
          }}
          aria-labelledby="occasion-title"
        >
          <div className="section-heading" data-reveal>
            <p className="eyebrow">GIFT IDEAS FOR EVERY OCCASION</p>
            <h2 id="occasion-title">
              Birthdays, weddings
              <br />
              and more.
            </h2>
          </div>
          <ChoiceTabs
            label="Choose a celebration"
            options={scenes.map((item, index) => ({
              value: index,
              label: item.tabLabel,
            }))}
            value={active}
            onChange={setActive}
          >
            <div className="people-frame" data-reveal>
              <Celebration
                active={active}
                onChange={setActive}
                suspended={sample !== null || paused || celebrationFocused}
              />
              <button
                className="photo-caption"
                data-motion-part
                onClick={() =>
                  setSample({
                    occasion: scene.occasion,
                    view: "invitation-wishlist",
                  })
                }
              >
                <ProductPhoto product={scene.gift} />
                <span>
                  <small>{scene.heading}</small>
                  <strong>{products[scene.gift].name}</strong>
                  <span>Preview invitation and wishlist</span>
                </span>
              </button>
            </div>
          </ChoiceTabs>
          <p className="occasion-note">
            Birthdays, weddings, christenings and new beginnings.{" "}
            <button
              onClick={() =>
                setSample({ occasion: "christening", view: "invitation" })
              }
            >
              View a christening invitation
            </button>
          </p>
        </section>

        <section
          className="faq-section section-wrap"
          id="questions"
          aria-labelledby="faq-title"
        >
          <div className="section-heading" data-reveal>
            <p className="eyebrow">A FEW THINGS TO KNOW</p>
            <h2 id="faq-title">Your questions, answered.</h2>
          </div>
          <div className="faq-list">
            {questions.map(([question, answer]) => (
              <details key={question} data-reveal>
                <summary>
                  {question}
                  <Icon name="plus" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section
          className="closing-section section-wrap"
          aria-labelledby="closing-title"
        >
          <div className="closing-panel" data-reveal>
            <div className="closing-copy">
              <p className="eyebrow">FREE. NO ACCOUNT NEEDED.</p>
              <h2 id="closing-title">
                <RevealLines>
                  <span>Create your</span>
                  <span>wishlist.</span>
                </RevealLines>
              </h2>
              <p>Add gift ideas, then share your link.</p>
              <Link className="button" href="/wishlists/new">
                Create a free wishlist
              </Link>
              <Link className="closing-invite" href="/new">
                Or create an invitation
              </Link>
            </div>
            <CelebrationArt compact />
          </div>
        </section>
      </main>
      <footer className="site-footer section-wrap">
        <Link className="wordmark" href="/">
          wishfully<span>.</span>
        </Link>
        <p>Wishlists and invitations, made easy to share.</p>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy</Link>
          <Link href="/reservations">My reservations</Link>
          <Link href="/wishlists/new">Free wishlist</Link>
          <Link href="/login">Sign in</Link>
        </nav>
        <a className="back-top" href="#main">
          Back to top
        </a>
      </footer>
      <SampleDialog selection={sample} onClose={() => setSample(null)} />
    </div>
  );
}
