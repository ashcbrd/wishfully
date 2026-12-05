"use client";

import { BrandSymbol } from "../icons/brand-symbol";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "../icons/icon";
import { ChoiceTabs } from "../choice-tabs";
import { Celebration } from "./celebration";
import { CelebrationArt } from "./celebration-art";
import { ProductPhoto } from "./product-photo";
import { SampleDialog } from "./sample-dialog";
import { useLandingMotion, useReducedMotion } from "./motion";
import { occasions, products, scenes, peso, type Occasion } from "./samples";
import styles from "./home.module.css";

const questions = [
  [
    "Do my guests need an account?",
    "No. Guests can open your invitation, RSVP and choose a gift without signing up. Only hosts need an account to save and publish an event.",
  ],
  [
    "Can I make just a wishlist?",
    "Yes. Create a free standalone wishlist without an account, then share its link or QR code. Guests can browse your gift ideas and store links. Standalone wishlists do not have reservation buttons, so duplicate gifts are possible.",
  ],
  [
    "Who gets to see my gift ideas?",
    "For an event, you get an invitation-only link and a separate invitation with your wishlist. Share each with the guests you choose. Anyone with a shared link can forward it, so share thoughtfully.",
  ],
  [
    "Will I know who picked a gift?",
    "Gift reservation activity stays out of your host dashboard. Guests with the event wishlist can see which gifts are available, so a host opening that guest link can also see availability.",
  ],
  [
    "How long does my page stay available?",
    "Free invitations stay available for 30 days from their first publication. Standalone free wishlists last 30 days from creation. Editing does not restart either period.",
  ],
  [
    "Does reserving a gift buy it?",
    "No. A reservation lets other guests know a gift has been chosen. The guest still purchases it from the store. Wishfully does not collect payment for gifts.",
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
  const [sample, setSample] = useState<{
    occasion: Occasion;
    wishlist: boolean;
  } | null>(null);
  useLandingMotion(root, stage, reduced);
  const scene = scenes[active];
  const event = occasions.birthday;
  const explore = () => setSample({ occasion: "birthday", wishlist: true });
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
          <a href="#questions">Good to know</a>
        </nav>
        <div className="header-actions">
          <Link href="/login">Sign in</Link>
          <Link className="button small" href="/wishlists/new">
            Make a wishlist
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
              <p className="eyebrow">A LITTLE WISH. A LOVELY SURPRISE.</p>
              <h1 id="hero-title">
                <span>The gifts you want.</span>
                <span>The people you love.</span>
              </h1>
              <p className="hero-description">
                Thoughtful wishlists. Beautiful invitations. All your people,
                together.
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
                Free to start. Easy to share. No guest sign-up.
              </p>
            </div>
            <div className="card-stack">
              <div className="stack-layer layer-yellow" />
              <div className="stack-layer layer-pink" />
              <div className="art-panel">
                <CelebrationArt />
                <div className="art-caption">
                  <p>
                    A little more
                    <br />
                    thoughtful.
                  </p>
                  <button className="button light" onClick={explore}>
                    Explore a sample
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
                  MADE FOR THE JOY OF GIVING
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="ways-section section-wrap"
          id="how-it-works"
          aria-labelledby="ways-title"
        >
          <div className="section-heading" data-reveal>
            <p className="eyebrow">YOUR CELEBRATION. YOUR WAY.</p>
            <h2 id="ways-title">
              Good gifts.
              <br />
              Great company.
            </h2>
            <p>
              Start with a few wishes. Bring the celebration along if you like.
            </p>
          </div>
          <div className="ways-grid">
            <article className="wishlist-demo" data-reveal>
              <div className="demo-heading">
                <Icon name="gift" />
                <span>Your wishlist, in one place.</span>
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
                      onClick={explore}
                      aria-label={`Explore sample gift: ${products[id].name}`}
                    >
                      <ProductPhoto product={id} />
                      <span>{products[id].name}</span>
                      <strong>{peso(products[id].price)}</strong>
                    </button>
                  ))}
                </div>
                <div className="share-strip">
                  <Icon name="link" />
                  <span>One link. So many thoughtful possibilities.</span>
                </div>
              </div>
              <div className="demo-footer">
                <p>
                  Gift ideas, photos and store links. Share your free wishlist
                  without an account.
                </p>
                <Link href="/wishlists/new">Make your own wishlist</Link>
              </div>
            </article>
            <article className="invitation-demo" data-reveal>
              <div className="demo-heading">
                <Icon name="envelope" />
                <span>An invitation that feels like you.</span>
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
                <div className="little-invitation" key={String(withWishlist)}>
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
                      ? "A few wishes, just for you."
                      : "Your company is the best gift."}
                  </span>
                  <button
                    className="button small"
                    onClick={() =>
                      setSample({
                        occasion: "birthday",
                        wishlist: withWishlist,
                      })
                    }
                  >
                    Open sample invitation
                  </button>
                </div>
              </ChoiceTabs>
              <div className="demo-footer">
                <p>
                  Share the celebration with everyone. Include your wishlist for
                  the guests you choose.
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
              src="/celebration/envelope.webp"
              alt=""
              width={140}
              height={140}
            />
            <h2 id="joy-title">
              Less guessing.
              <br />
              <span>More joy.</span>
            </h2>
            <Image
              className="joy-heart"
              src="/celebration/heart.webp"
              alt=""
              width={150}
              height={150}
            />
          </div>
          <div className="steps">
            <article className="step step-yellow" data-reveal>
              <p className="eyebrow">MAKE IT PERSONAL</p>
              <h3>
                A few things
                <br />
                you’d really love.
              </h3>
              <p>
                Add gift ideas with prices, photos and the exact colours or
                sizes you have in mind.
              </p>
              <div className="step-art">
                <Image
                  src="/celebration/gift.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href="/wishlists/new">Start your wishlist</Link>
            </article>
            <article className="step step-pink" data-reveal>
              <p className="eyebrow">BRING PEOPLE TOGETHER</p>
              <h3>
                A little invite.
                <br />A big occasion.
              </h3>
              <p>
                A birthday, a wedding, a new beginning. Give your guests the
                details and an easy RSVP.
              </p>
              <div className="step-art">
                <Image
                  src="/celebration/envelope.webp"
                  alt=""
                  width={260}
                  height={260}
                />
              </div>
              <Link href="/new">Make an invitation</Link>
            </article>
            <article className="step step-wine" data-reveal>
              <p className="eyebrow">SHARE THE JOY</p>
              <h3>
                Send a link.
                <br />
                Make someone’s day.
              </h3>
              <p>
                Drop your wishlist link into a message or put its QR code on
                your invitation or Story.
              </p>
              <div className="step-art link-art" aria-hidden="true">
                <BrandSymbol name="link" size={160} />
                <span>Made to be shared.</span>
              </div>
              <button onClick={explore}>See how it feels</button>
            </article>
          </div>
        </section>

        <section
          className="facts-section section-wrap"
          aria-label="Simple by design"
        >
          <p className="big-statement" data-reveal>
            Less organising.
            <br />
            More{" "}
            <span className="inline-heart">
              <Image
                src="/celebration/heart.webp"
                alt=""
                width={80}
                height={80}
              />
            </span>{" "}
            looking forward
            <br />
            to being together.
          </p>
          <div className="fact" data-reveal>
            <div className="fact-art pink">
              <BrandSymbol name="link" size={112} />
            </div>
            <p className="fact-number">
              <span className="fact-sticker">ALL TOGETHER</span>1
              <span> link</span>
            </p>
            <div>
              <h3>Your wishes, easy to share.</h3>
              <p>
                One public page with all your gift ideas. Send the link or
                download its QR code.
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art yellow">
              <BrandSymbol name="envelope" size={112} />
            </div>
            <p className="fact-number">
              <span className="fact-sticker pink-sticker">COME AS YOU ARE</span>
              0<span> sign-ups</span>
            </p>
            <div>
              <h3>A warm welcome for guests.</h3>
              <p>
                No account needed to browse, RSVP or reserve a gift on an event
                wishlist.
              </p>
            </div>
          </div>
          <div className="fact" data-reveal>
            <div className="fact-art wine">
              <BrandSymbol name="calendar" size={112} />
            </div>
            <p className="fact-number" aria-label="30 days">
              <span className="fact-sticker">FREE HOSTING</span>
              <span aria-hidden="true" data-count="30">
                30
              </span>
              <span aria-hidden="true"> days</span>
            </p>
            <div>
              <h3>Room for your next occasion.</h3>
              <p>
                From first publication for invitations. From creation for
                standalone wishlists.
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
            <p className="eyebrow">BIG DAYS. LITTLE MILESTONES.</p>
            <h2 id="occasion-title">
              For every reason
              <br />
              to get together.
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
            <div className="people-frame">
              <Celebration
                active={active}
                onChange={setActive}
                suspended={sample !== null || paused || celebrationFocused}
              />
              <button
                className="photo-caption"
                onClick={() =>
                  setSample({ occasion: scene.occasion, wishlist: true })
                }
              >
                <ProductPhoto product={scene.gift} />
                <span>
                  <small>{scene.heading}</small>
                  <strong>{products[scene.gift].name}</strong>
                  <span>Explore this sample</span>
                </span>
              </button>
            </div>
          </ChoiceTabs>
          <p className="occasion-note">
            Birthdays, weddings, christenings and new beginnings.{" "}
            <button
              onClick={() =>
                setSample({ occasion: "christening", wishlist: false })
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
            <h2 id="faq-title">Glad you asked.</h2>
          </div>
          <div className="faq-list">
            {questions.map(([question, answer]) => (
              <details key={question}>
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
          <div className="closing-panel">
            <div className="closing-copy" data-reveal>
              <p className="eyebrow">FOR THE JOY OF GIVING</p>
              <h2 id="closing-title">
                Make a little
                <br />
                room for joy.
              </h2>
              <p>Your next celebration starts with a wish.</p>
              <Link className="button" href="/wishlists/new">
                Create a free wishlist
              </Link>
              <Link className="closing-invite" href="/new">
                Or start an invitation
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
        <p>For the joy of giving and getting together.</p>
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
