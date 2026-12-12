"use client";

import { anonymousGiftLimit, accountGiftLimit } from "@/domain/free-wishlist";
import { eventsEnabled } from "@/domain/launch";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import { useRef, useState } from "react";
import { BrandSymbol } from "../icons/brand-symbol";
import { BrandLogo } from "../brand-logo";
import { AccountMenu, useNavigationProfile } from "../account-menu";
import { Icon } from "../icons/icon";
import { ChoiceTabs } from "../choice-tabs";
import { Celebration } from "./celebration";
import { CelebrationArt } from "./celebration-art";
import { WaysToUse } from "./ways-to-use";
import { HomeNavigation, homeNavigationLinks } from "./navigation";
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
    `Up to ${anonymousGiftLimit} items without an account, or ${accountGiftLimit} with a free account. Cash gifts count as one item. Photos, store links, sizes and other details are optional.`,
  ],
  [
    "Does anyone need an account?",
    `You can add up to ${anonymousGiftLimit} items without signing up. A free account unlocks every wishlist and Story design, gives you ${accountGiftLimit} items per list, and keeps your lists in My wishlists. Family and friends never need an account to view your wishlist.`,
  ],
  [
    "Are cash gifts only for GCash?",
    "No. Use GCash, Maya, your bank or another service you receive money through. Each cash gift can include up to three ways to send money. You’re sharing your account details or payment QR, not connecting your payment account to Wishfully.",
  ],
  [
    "What does Google sign-in share with Wishfully?",
    "Google shares your name, email address and profile photo so we can recognize your account and keep your saved wishlists together. We do not ask for your Gmail, contacts or Google Drive files. Your profile is not added to your public wishlist, and signing in does not subscribe you to marketing emails.",
  ],
  [
    "Who can see my wishlist and payment QR?",
    "Anyone with your wishlist link or QR code can open the list, see any payment details you’ve added and pass them on. Only add information you’re comfortable sharing this way.",
  ],
  [
    "How do people give a gift?",
    "They follow a store link to buy an item, or use their own wallet or banking app to send cash. Wishfully doesn’t collect money, reserve gifts or track purchases and transfers. More than one person may choose the same gift.",
  ],
  [
    "How long will my wishlist stay online?",
    "For 30 days after you create it. Adding or changing gifts won’t extend that time. You’ll see the expiry date in your editor, and you can delete the list earlier if you’d like.",
  ],
  [
    "How do I edit my wishlist later?",
    "Save your private editing link, or save the wishlist to a free account and find it later in My wishlists. Anonymous lists can be edited by anyone with their private link. Saved lists require signing in to their account. We can’t recover an anonymous list if you lose its editing link and browser shortcut before saving it to an account.",
  ],
  [
    "What’s the difference between the two QR codes?",
    "Your wishlist QR opens the whole list. A payment QR comes from your wallet or bank and is used to send money in a compatible payment app. Share the wishlist QR when you want people to browse your gift ideas.",
  ],
] as const;

export function HomeHero() {
  const router = useRouter();
  const profile = useNavigationProfile();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [celebrationFocused, setCelebrationFocused] = useState(false);
  const [sample, setSample] = useState<SampleView | null>(null);
  function openSample(selection: SampleView) {
    if (!eventsEnabled || selection.view === "wishlist") {
      router.push(`/wishlists/sample/${selection.occasion}`);
    } else setSample(selection);
  }
  useLandingMotion(root, stage, reduced);
  const scene = scenes[active];
  const explore = () =>
    openSample({
      occasion: "birthday",
      view: eventsEnabled ? "invitation-wishlist" : "wishlist",
    });
  return (
    <div
      ref={root}
      className={styles.root}
      data-reduced={reduced}
      data-paused={sample !== null}
    >
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          <BrandLogo />
          <span className="wordmark-art" aria-hidden="true">
            <BrandLogo light />
          </span>
        </Link>
        <HomeNavigation />
        <div className="header-actions" data-signed-in={Boolean(profile)}>
          {!profile && (
            <Link className="header-sign-in" href="/login">
              Sign in
            </Link>
          )}
          {!profile && (
            <Link className="button small" href="/wishlists/new">
              Create wishlist
            </Link>
          )}
          <HomeNavigation mobile />
          <AccountMenu links={homeNavigationLinks} />
        </div>
      </header>
      <main id="main">
        {renderHero()}

        <WaysToUse onPreview={openSample} />
        <section
          className="joy-section section-wrap"
          id="how-it-works"
          aria-labelledby="joy-title"
        >
          <div className="joy-heading" data-reveal data-loop>
            <Image
              className="joy-envelope"
              data-motion-part
              src={brandArtwork.envelope}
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
              src={brandArtwork.heart}
              alt=""
              width={150}
              height={150}
            />
          </div>
          <div className="steps">
            <article className="step step-yellow" data-reveal data-loop>
              <p className="eyebrow">01 · MAKE IT YOURS</p>
              <h3>
                Name your
                <br />
                wishlist.
              </h3>
              <p>
                Give your list a name. Add a note if you’d like. Keep your
                private editing link so you can come back later.
              </p>
              <div className="step-art" data-motion-part aria-hidden="true">
                <Image
                  src={brandArtwork.gift}
                  alt=""
                  width={260}
                  height={260}
                />
                <span className="step-note name-note">
                  Sofia’s Christmas wishes
                </span>
              </div>
              <Link href="/wishlists/new">Create wishlist</Link>
            </article>
            <article className="step step-pink" data-reveal data-loop>
              <p className="eyebrow">
                {eventsEnabled ? "PLANNING AN EVENT?" : "02 · ADD YOUR WISHES"}
              </p>
              <h3>
                {eventsEnabled ? "Invite guests." : "Add what"}
                <br />
                {eventsEnabled ? "See who’s coming." : "you’d love."}
              </h3>
              <p>
                {eventsEnabled
                  ? "Share the date, location and dress code. Guests can tell you if they’re coming without creating an account."
                  : "Add a gift idea or a cash gift. Photos, store links and estimated prices are optional."}
              </p>
              <div className="step-art" data-motion-part aria-hidden="true">
                <Image
                  src={brandArtwork.envelope}
                  alt=""
                  width={260}
                  height={260}
                />
                <span className="step-note detail-note">
                  A photo. A link. A little hint.
                </span>
              </div>
              <Link href={eventsEnabled ? "/new" : "/wishlists/new"}>
                {eventsEnabled
                  ? "Create an invitation"
                  : "Create a wishlist with cash gifts"}
              </Link>
            </article>
            <article className="step step-wine" data-reveal data-loop>
              <p className="eyebrow">03 · SHARE YOUR LIST</p>
              <h3>
                Share a link.
                <br />
                Or a QR code.
              </h3>
              <p>
                Take a look at your public wishlist, then send its link or QR
                code in a message or Story. Keep your editing link to yourself.
              </p>
              <div
                className="step-art link-art"
                data-motion-part
                aria-hidden="true"
              >
                <BrandSymbol name="link" size={160} />
                <span className="share-demo-link">
                  One link to your gift ideas.
                </span>
              </div>
              <button
                onClick={() =>
                  openSample({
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

        {renderFacts()}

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
              For birthdays, Christmas
              <br />
              or just because.
            </h2>
            <p>
              Celebrating something special, or just sharing what you’d love?
              Send your wishlist as a link or QR code, any time.
            </p>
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
                suspended={sample !== null || celebrationFocused}
              />
              <button
                className="photo-caption"
                data-motion-part
                onClick={() =>
                  openSample({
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
            Whatever you’re celebrating, a few ideas can help.{" "}
            {!eventsEnabled && (
              <>
                <button
                  onClick={() =>
                    openSample({ occasion: "christmas", view: "wishlist" })
                  }
                >
                  View a Christmas wishlist
                </button>
                {" · "}
              </>
            )}
            <button
              onClick={() =>
                openSample({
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
              ([question, answer], index) => (
                <details
                  key={question}
                  data-reveal
                  style={{ transitionDelay: `${Math.min(index, 4) * 45}ms` }}
                >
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
                  <span>What would</span>
                  <span>you love?</span>
                </RevealLines>
              </h2>
              <p>
                Start with a few things you’ve had your eye on. Share your list
                when someone asks.
              </p>
              <Link className="button" href="/wishlists/new">
                Create wishlist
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
      <footer className="site-footer section-wrap" data-reveal>
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          <BrandLogo />
        </Link>
        <p>
          {eventsEnabled
            ? "Wishlists and invitations, made easy to share."
            : "A little help choosing a gift you’ll love."}
        </p>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy</Link>
          <Link href="/guides">Wishlist guides</Link>
          {!profile && <Link href="/login">Sign in</Link>}
          {eventsEnabled && <Link href="/reservations">My reservations</Link>}
          <Link href="/wishlists/new">Free wishlist</Link>
        </nav>
        <a className="back-top" href="#main">
          Back to top
        </a>
      </footer>
      <aside className={styles.mobileCreateBar} aria-label="Start a wishlist">
        <Link className="button accent" href="/wishlists/new">
          Create wishlist
        </Link>
      </aside>
      <SampleDialog selection={sample} onClose={() => setSample(null)} />
    </div>
  );

  function renderHero() {
    return (
      <section ref={stage} className="hero-scroll" aria-labelledby="hero-title">
        <div className="hero-pin">
          <div className="hero-copy">
            <p className="eyebrow">
              {eventsEnabled
                ? "WISHLISTS AND EVENT INVITATIONS"
                : "YOUR FREE ONLINE WISHLIST"}
            </p>
            <h1 id="hero-title">
              <span>Make a wishlist.</span>
              <span>Help them choose a gift.</span>
            </h1>
            <p className="hero-description">
              {eventsEnabled
                ? "Add gift ideas and store links. Share by link or QR code. For events, create invitations and see who’s coming."
                : "Add gift ideas, store links and optional cash gifts. Share your wishlist by link or QR code, so family and friends don’t have to guess."}
            </p>
            <div className="hero-actions">
              <Link className="button accent" href="/wishlists/new">
                Create wishlist
              </Link>
              {eventsEnabled ? (
                <Link className="button outline" href="/new">
                  Create an invitation
                </Link>
              ) : (
                <button
                  className="button outline hero-example"
                  onClick={explore}
                >
                  See a sample wishlist
                </button>
              )}
            </div>
            <p className="guest-note">
              {eventsEnabled
                ? "No account needed for a wishlist. Sign in to publish an event."
                : `${anonymousGiftLimit} items without an account. ${accountGiftLimit} with a free account. Lists expire after 30 days.`}
            </p>
          </div>
          <div className="card-stack">
            <div className="stack-layer layer-yellow" />
            <div className="stack-layer layer-pink" />
            <div className="art-panel">
              <CelebrationArt />
              <div className="art-caption">
                <p>
                  Take a look at
                  <br />
                  what they’ll see.
                </p>
                <button className="button light" onClick={explore}>
                  {eventsEnabled
                    ? "Preview an invitation"
                    : "Preview a wishlist"}
                </button>
              </div>
              <span className="art-panel-label">
                {eventsEnabled
                  ? "INVITATIONS, GIFT IDEAS AND GUEST REPLIES"
                  : "FOR EVERY “WHAT WOULD YOU LIKE?”"}
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  function renderFacts() {
    return (
      <section
        className="facts-section section-wrap"
        aria-label="Simple by design"
      >
        <p className="big-statement" data-reveal data-loop>
          <RevealLines>
            <span>Help them choose</span>
            <span>
              something{" "}
              <span className="inline-heart">
                <Image src={brandArtwork.heart} alt="" width={80} height={80} />
              </span>{" "}
              you’ll love.
            </span>
          </RevealLines>
        </p>
        <div className="fact" data-reveal data-loop>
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
              No need to send separate photos and product links. Put them on
              your wishlist. You can update it later without sending a new link.
            </p>
          </div>
        </div>
        <div className="fact" data-reveal data-loop>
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
                : "Just open the link."}
            </h3>
            <p>
              {eventsEnabled
                ? "Friends and family can open your link without signing in. Event guests can also RSVP and reserve gifts."
                : "Make your list in your browser. Family and friends can open it without signing in or downloading an app."}
            </p>
          </div>
        </div>
        <div className="fact" data-reveal data-loop>
          <div className="fact-art wine" data-motion-part>
            <BrandSymbol name="calendar" size={112} />
          </div>
          <p
            className="fact-number"
            data-motion-part
            aria-label={
              eventsEnabled
                ? "30 days"
                : `Up to ${anonymousGiftLimit} gift ideas without an account`
            }
          >
            <span className="fact-sticker">
              {eventsEnabled ? "TIME TO SHARE" : "UP TO"}
            </span>
            <span
              aria-hidden="true"
              data-count={eventsEnabled ? 30 : anonymousGiftLimit}
            >
              {eventsEnabled ? 30 : anonymousGiftLimit}
            </span>
            <span aria-hidden="true">{eventsEnabled ? " days" : " gifts"}</span>
          </p>
          <div className="fact-copy" data-motion-part>
            <h3>
              {eventsEnabled
                ? "Your wishlist stays online for 30 days."
                : "Give them a few options."}
            </h3>
            <p>
              {eventsEnabled
                ? "The countdown starts when you create a free wishlist or first publish an event invitation."
                : `Start with up to ${anonymousGiftLimit} items without an account. Save your list to a free account for ${accountGiftLimit}. Add ideas at different prices so everyone can choose what works for them.`}
            </p>
          </div>
        </div>
      </section>
    );
  }
}
