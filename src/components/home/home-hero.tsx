"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "../icons/icon";
import { Celebration } from "./celebration";
import { ProductPhoto } from "./product-photo";
import { SampleDialog } from "./sample-dialog";
import { occasions, products, scenes, type Occasion } from "./samples";
import styles from "./home.module.css";

export function HomeHero() {
  const [active, setActive] = useState(0);
  const [occasion, setOccasion] = useState<Occasion>("birthday");
  const [sample, setSample] = useState<{
    occasion: Occasion;
    wishlist: boolean;
  } | null>(null);
  const scene = scenes[active];
  const event = occasions[occasion];
  function explore() {
    setSample({ occasion: scene.occasion, wishlist: true });
  }
  return (
    <div className={styles.root}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          wishfully<span aria-hidden="true">.</span>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <button onClick={explore}>View a sample</button>
          <Link href="/wishlists/new">Free wishlist</Link>
          <Link href="/login">Sign in</Link>
          <Link className="button small" href="/new">
            Create an invitation
          </Link>
        </nav>
      </header>
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <Celebration
            active={active}
            onChange={setActive}
            suspended={sample !== null}
          />
          <div className="hero-copy">
            <p className="eyebrow">YOUR CELEBRATION. YOUR WAY.</p>
            <h1 id="hero-title">
              The gifts you want.
              <br />
              The people you love.
            </h1>
            <p className="hero-description">
              Invite everyone you love. Share your wishlist with the guests you
              choose.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/new">
                Create an invitation
              </Link>
              <button className="text-button" onClick={explore}>
                Explore a sample
              </button>
            </div>
            <p className="guest-note">
              Easy to share. No guest sign-up needed.
            </p>
          </div>
          <button
            className="photo-caption"
            aria-label="View the sample wishlist for this celebration"
            onClick={explore}
          >
            <span className="wish-heading">{scene.heading}</span>
            <ProductPhoto product={scene.gift} />
            <span className="wish-detail">
              <strong>{products[scene.gift].name}</strong>
              <span>{scene.detail}</span>
            </span>
            <span className="wish-link">View this sample wishlist</span>
          </button>
        </section>
        <section
          className="free-wishlist-callout"
          aria-labelledby="free-wishlist-title"
        >
          <div>
            <p className="eyebrow">FREE. NO ACCOUNT NEEDED.</p>
            <h2 id="free-wishlist-title">
              A little Christmas wish, ready to share.
            </h2>
            <p>
              Collect gift ideas and share one link or QR code. Everyone can
              browse, with no reservations.
            </p>
          </div>
          <Link className="button" href="/wishlists/new">
            Create a free wishlist
          </Link>
        </section>
        <section
          className="how-section"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <div className="section-heading">
            <p className="eyebrow">INVITE YOUR WAY.</p>
            <h2 id="how-title">
              One celebration.
              <br />
              Two ways to invite.
            </h2>
            <p>
              An invitation for your celebration. A wishlist for the guests you
              choose.
            </p>
          </div>
          <div className="steps">
            <article>
              <Icon name="clipboard" />
              <h3>Make it personal.</h3>
              <p>
                Start with your event details. Add a wishlist with gift ideas
                for different budgets.
              </p>
            </article>
            <article>
              <Icon name="link" />
              <h3>Choose what to share.</h3>
              <p>
                Send <strong>Invitation only</strong> for event details and
                RSVP, or <strong>Invitation + wishlist</strong> to include gift
                ideas.
              </p>
            </article>
            <article>
              <Icon name="gift" />
              <h3>Keep gifts a surprise.</h3>
              <p>
                Guests with your wishlist can reserve a gift without signing up.
                Their gift choices stay out of your host dashboard.
              </p>
            </article>
          </div>
        </section>
        <section className="occasion-section" aria-labelledby="occasion-title">
          <div>
            <p className="eyebrow">BIG DAYS. LITTLE MILESTONES.</p>
            <h2 id="occasion-title">
              For every reason
              <br />
              to get together.
            </h2>
            <p>
              Birthdays, weddings, christenings and new beginnings. Bring your
              people together, with or without a wishlist.
            </p>
            <div
              className="occasion-options"
              role="group"
              aria-label="Choose a sample celebration"
            >
              {(["birthday", "wedding", "christening"] as const).map((id) => (
                <button
                  key={id}
                  onClick={() => setOccasion(id)}
                  aria-pressed={occasion === id}
                >
                  {id[0].toUpperCase() + id.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="event-preview">
            <span className="event-label">YOU’RE INVITED</span>
            <span className="event-monogram">{event.monogram}</span>
            <strong>{event.title}</strong>
            <span className="event-date">
              {event.date} · {event.location}
            </span>
            <div className="sample-choices">
              <button onClick={() => setSample({ occasion, wishlist: false })}>
                Invitation only
              </button>
              <button onClick={() => setSample({ occasion, wishlist: true })}>
                Invitation + wishlist
              </button>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <Link className="wordmark" href="/">
          wishfully<span aria-hidden="true">.</span>
        </Link>
        <p>For the joy of giving and getting together.</p>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy</Link>
          <Link href="/reservations">My reservations</Link>
          <Link href="/wishlists/new">Free wishlist</Link>
          <Link href="/login">Sign in</Link>
        </nav>
      </footer>
      <SampleDialog selection={sample} onClose={() => setSample(null)} />
    </div>
  );
}
