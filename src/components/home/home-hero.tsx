"use client";

import { eventsEnabled } from "@/domain/launch";
import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { BrandSymbol } from "../icons/brand-symbol";
import { Icon } from "../icons/icon";
import { ChoiceTabs } from "../choice-tabs";
import { Celebration } from "./celebration";
import { CelebrationArt } from "./celebration-art";
import { WaysToUse } from "./ways-to-use";
import { RevealLines } from "./reveal-lines";
import { ProductPhoto } from "./product-photo";
import { SampleDialog, type SampleView } from "./sample-dialog";
import { useLandingMotion, useReducedMotion } from "./motion";
import { products, scenes } from "./samples";
import styles from "./home.module.css";

const questions = [
  [
    "What’s the difference between a free wishlist and an event wishlist?",
    "A free wishlist is a page of gift ideas and store links. You can create one without an account. It has no gift reservations. An event wishlist is part of an invitation. Guests can reserve a gift to let others know they plan to buy it.",
  ],
  [
    "Do I or the people viewing my wishlist need an account?",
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

const launchQuestions = [
  [
    "What can I put on my wishlist?",
    "Add up to 30 gifts. Items need a name and price; photos, store links and other details are optional. You can also add Christmas cash gifts or something you’re saving for.",
  ],
  [
    "Do I or the people viewing my wishlist need an account?",
    "No. Create and share a wishlist without signing up. Save your private editing link so you can make changes later. Anyone with your public link can open it without an account.",
  ],
  [
    "Are cash gifts only for GCash?",
    "No. You can add receiving details from GCash, Maya, a bank or another payment service you use. Add up to three methods per cash gift. This displays your details; it does not connect your payment account to Wishfully.",
  ],
  [
    "Who can see my wishlist and payment QR?",
    "Anyone with your public link or QR code can view and forward it, including the payment details you add. Only share details you’re comfortable making available to those people.",
  ],
  [
    "Does Wishfully collect payments or reserve gifts?",
    "No. People buy items from the store or send cash in their own payment app. Wishfully does not reserve gifts or track purchases and transfers, so more than one person may choose the same gift.",
  ],
  [
    "How long will my wishlist stay online?",
    "Your free wishlist stays online for 30 days from creation. Editing does not restart that period. You can delete it earlier using your private editing link.",
  ],
  [
    "How do I edit my wishlist later?",
    "Save your private editing link after creating your wishlist. This browser also remembers your most recent list. Signing in does not recover a lost link. Share only the public wishlist link with other people.",
  ],
  [
    "What’s the difference between the two QR codes?",
    "Your wishlist QR opens your list. A payment QR comes from your wallet or bank and helps someone send you a cash gift in a compatible payment app. Keep the two codes separate when sharing.",
  ],
] as const;

export function HomeHero() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);
  const [celebrationFocused, setCelebrationFocused] = useState(false);
  const [sample, setSample] = useState<SampleView | null>(null);
  useLandingMotion(root, stage, reduced);
  const scene = scenes[active];
  const explore = () =>
    setSample({
      occasion: eventsEnabled ? "birthday" : "christmas",
      view: eventsEnabled ? "invitation-wishlist" : "wishlist",
    });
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
          <Link href="/guides">Guides</Link>
          <a href="#questions">FAQs</a>
        </nav>
        <div className="header-actions">
          {eventsEnabled && <Link href="/login">Sign in</Link>}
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
              <p className="eyebrow">
                {eventsEnabled
                  ? "WISHLISTS AND EVENT INVITATIONS"
                  : "GIFT IDEAS. CASH GIFTS. ONE WISHLIST."}
              </p>
              <h1 id="hero-title">
                <span>The gifts you’d love.</span>
                <span>One wishlist to share.</span>
              </h1>
              <p className="hero-description">
                {eventsEnabled
                  ? "Add gift ideas and store links. Share by link or QR code. For events, create invitations and see who’s coming."
                  : "Give family and friends a few ideas when they ask. Add gift ideas, store links and optional cash-gift details, then share your wishlist by link or QR code."}
              </p>
              <div className="hero-actions">
                <Link className="button accent" href="/wishlists/new">
                  Create my free wishlist
                </Link>
                {eventsEnabled ? (
                  <Link className="button outline" href="/new">
                    Create an invitation
                  </Link>
                ) : (
                  <button className="button outline" onClick={explore}>
                    See a sample wishlist
                  </button>
                )}
              </div>
              <p className="guest-note">
                {eventsEnabled
                  ? "No account needed for a wishlist. Sign in to publish an event."
                  : "Free. No account needed. Lists expire 30 days after creation."}
              </p>
            </div>
            <div className="card-stack">
              <div className="stack-layer layer-yellow" />
              <div className="stack-layer layer-pink" />
              <div className="art-panel">
                <CelebrationArt />
                <div className="art-caption">
                  <p>
                    See your wishlist
                    <br />
                    through their eyes.
                  </p>
                  <button className="button light" onClick={explore}>
                    {eventsEnabled
                      ? "Preview an invitation"
                      : "Preview a wishlist"}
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
                  {eventsEnabled
                    ? "INVITATIONS, GIFT IDEAS AND GUEST REPLIES"
                    : "A FEW IDEAS FOR THE PEOPLE ASKING."}
                </span>
              </div>
            </div>
          </div>
        </section>

        <WaysToUse onPreview={setSample} />
        <section
          className="joy-section section-wrap"
          id="how-it-works"
          aria-labelledby="joy-title"
        >
          <div className="joy-heading" data-reveal>
            <Image
              className="joy-envelope"
              data-motion-part
              src="/artwork/envelope.webp"
              alt=""
              width={140}
              height={140}
            />
            <h2 id="joy-title">
              <RevealLines>
                <span>Your wishlist,</span>
                <span className="accent-line">ready in three steps.</span>
              </RevealLines>
            </h2>
            <Image
              className="joy-heart"
              data-motion-part
              src="/artwork/heart.webp"
              alt=""
              width={150}
              height={150}
            />
          </div>
          <div className="steps">
            <article className="step step-yellow" data-reveal>
              <p className="eyebrow">01 · MAKE IT YOURS</p>
              <h3>
                Name your
                <br />
                wishlist.
              </h3>
              <p>
                Give your list a name and add an optional message. Save your
                private editing link so you can make changes later.
              </p>
              <div className="step-art" data-motion-part>
                <Image
                  src="/artwork/gift.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href="/wishlists/new">Create my free wishlist</Link>
            </article>
            <article className="step step-pink" data-reveal>
              <p className="eyebrow">
                {eventsEnabled ? "PLANNING AN EVENT?" : "02 · ADD YOUR WISHES"}
              </p>
              <h3>
                {eventsEnabled ? "Invite guests." : "Gift ideas."}
                <br />
                {eventsEnabled ? "See who’s coming." : "Cash gifts, too."}
              </h3>
              <p>
                {eventsEnabled
                  ? "Share the date, location and dress code. Guests can tell you if they’re coming without creating an account."
                  : "Save an item with its name and price, or choose a cash gift. Add photos, store links or receiving details when you’re ready."}
              </p>
              <div className="step-art" data-motion-part>
                <Image
                  src="/artwork/envelope.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href={eventsEnabled ? "/new" : "/wishlists/new"}>
                {eventsEnabled
                  ? "Create an invitation"
                  : "Create a wishlist with cash gifts"}
              </Link>
            </article>
            <article className="step step-wine" data-reveal>
              <p className="eyebrow">03 · SHARE YOUR LIST</p>
              <h3>
                Share a link.
                <br />
                Or a QR code.
              </h3>
              <p>
                Check your public wishlist, then copy its link or download its
                QR code. Keep your editing link to yourself.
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
                  setSample({
                    occasion: eventsEnabled ? "birthday" : "christmas",
                    view: "wishlist",
                  })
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
                    src="/artwork/heart.webp"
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
              <h3>One list to send when they ask.</h3>
              <p>
                Give people a single place to browse your wishes. Saved changes
                appear on the same link, so you can update it after sharing.
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art yellow" data-motion-part>
              <BrandSymbol name="envelope" size={112} />
            </div>
            <p className="fact-number" data-motion-part>
              <span className="fact-sticker pink-sticker">FOR EVERYONE</span>0
              <span> sign-ups</span>
            </p>
            <div className="fact-copy" data-motion-part>
              <h3>
                {eventsEnabled
                  ? "Guests do not need an account."
                  : "Easy for you to make. Easy for them to open."}
              </h3>
              <p>
                {eventsEnabled
                  ? "Friends and family can open your link without signing in. Event guests can also RSVP and reserve gifts."
                  : "Start in your browser without registering. The people you share with can browse right away, with no account or app download."}
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art wine" data-motion-part>
              <BrandSymbol name="calendar" size={112} />
            </div>
            <p
              className="fact-number"
              data-motion-part
              aria-label={eventsEnabled ? "30 days" : "Up to 30 gift ideas"}
            >
              <span className="fact-sticker">
                {eventsEnabled ? "TIME TO SHARE" : "UP TO"}
              </span>
              <span aria-hidden="true" data-count="30">
                30
              </span>
              <span aria-hidden="true">
                {eventsEnabled ? " days" : " gifts"}
              </span>
            </p>
            <div className="fact-copy" data-motion-part>
              <h3>
                {eventsEnabled
                  ? "Your wishlist stays online for 30 days."
                  : "Room for different ways to give."}
              </h3>
              <p>
                {eventsEnabled
                  ? "The countdown starts when you create a free wishlist or first publish an event invitation."
                  : "Mix everyday items, something special and optional cash gifts. Include different prices so people can choose what works for them."}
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
              For Christmas, birthdays
              <br />
              and what comes next.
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
                    view: eventsEnabled ? "invitation-wishlist" : "wishlist",
                  })
                }
              >
                <ProductPhoto product={scene.gift} />
                <span>
                  <small>{scene.heading}</small>
                  <strong>{products[scene.gift].name}</strong>
                  <span>
                    {eventsEnabled
                      ? "Preview invitation and wishlist"
                      : "Preview this wishlist"}
                  </span>
                </span>
              </button>
            </div>
          </ChoiceTabs>
          <p className="occasion-note">
            A Christmas list for family, a birthday wish or something for a new
            home.{" "}
            {!eventsEnabled && (
              <>
                <button
                  onClick={() =>
                    setSample({ occasion: "christmas", view: "wishlist" })
                  }
                >
                  View a Christmas wishlist
                </button>
                {" · "}
              </>
            )}
            <button
              onClick={() =>
                setSample({
                  occasion: "christening",
                  view: eventsEnabled ? "invitation" : "wishlist",
                })
              }
            >
              {eventsEnabled
                ? "View a christening invitation"
                : "View a christening wishlist"}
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
            {(eventsEnabled ? questions : launchQuestions).map(
              ([question, answer]) => (
                <details key={question} data-reveal>
                  <summary>
                    {question}
                    <Icon name="plus" />
                  </summary>
                  <p>{answer}</p>
                </details>
              ),
            )}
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
                  <span>Ready when</span>
                  <span>they ask.</span>
                </RevealLines>
              </h2>
              <p>Give the people who want to celebrate you a place to start.</p>
              <Link className="button" href="/wishlists/new">
                Create my free wishlist
              </Link>
              {eventsEnabled && (
                <Link className="closing-invite" href="/new">
                  Or create an invitation
                </Link>
              )}
            </div>
            <CelebrationArt compact />
          </div>
        </section>
      </main>
      <footer className="site-footer section-wrap">
        <Link className="wordmark" href="/">
          wishfully<span>.</span>
        </Link>
        <p>
          {eventsEnabled
            ? "Wishlists and invitations, made easy to share."
            : "The gifts you’d love. One wishlist to share."}
        </p>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy</Link>
          <Link href="/guides">Wishlist guides</Link>
          {eventsEnabled && <Link href="/reservations">My reservations</Link>}
          <Link href="/wishlists/new">Free wishlist</Link>
          {eventsEnabled && <Link href="/login">Sign in</Link>}
        </nav>
        <a className="back-top" href="#main">
          Back to top
        </a>
      </footer>
      <SampleDialog selection={sample} onClose={() => setSample(null)} />
    </div>
  );
}
