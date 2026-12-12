"use client";

import {
  isSpecialDesign,
  specialDesignLocked,
  designIsLocked,
  designAccessLabel,
  type SpecialDesign,
} from "@/domain/special-designs";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  accountFreeStoryDesign,
  isFreeStoryDesign,
  storyDesignIds,
} from "@/domain/design-access";
import { wishlistThemeIds } from "@/domain/wishlist-theme";
import { DesignGate, type UnlockDesign } from "./design-gate";
import type { WishlistTheme } from "@/domain/wishlist-theme";
import { ThemePicker } from "@/components/controls/theme-picker";
import { TextField } from "@/components/controls/text-field";
import { wishlistThemes } from "./wishlist-theme";
import { Icon } from "@/components/icons/icon";
import { Share } from "@/components/share";
import {
  defaultStoryText,
  isStoryTextValid,
  storyDesigns,
  storyLabelSuggestions,
  storyTextLimits,
  type StoryDesign,
  type StoryText,
} from "@/domain/story-designs";
import type { createStoryRenderer } from "./render-story";
import styles from "./story-download.module.css";

type StoryProps = {
  slug: string;
  title: string;
  theme?: WishlistTheme;
  member: boolean;
  designAccess?: { referrals: number; unlocked: SpecialDesign[] };
  unlock: UnlockDesign;
};
type Renderer = Awaited<ReturnType<typeof createStoryRenderer>>;
type StorySettings = {
  design: StoryDesign;
  text: StoryText;
  theme: WishlistTheme | null;
};

export function StoryDownload({
  className,
  ...props
}: StoryProps & { className?: string }) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<StorySettings>({
    design: props.member ? "unwrapped" : accountFreeStoryDesign,
    text: defaultStoryText,
    theme: null,
  });
  const launcher = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const requested = new URL(window.location.href).searchParams.get("story");
      if (!props.member || !storyDesignIds.some((id) => id === requested))
        return;
      try {
        const stored = JSON.parse(
          sessionStorage.getItem("wishfully:story:" + props.slug) ?? "null",
        ) as StorySettings | null;
        if (
          stored &&
          storyDesignIds.some((id) => id === stored.design) &&
          (stored.theme === null ||
            wishlistThemeIds.some((id) => id === stored.theme)) &&
          stored.text &&
          [stored.text.label, stored.text.headline, stored.text.note].every(
            (value) => typeof value === "string",
          ) &&
          isStoryTextValid(stored.text)
        )
          setSettings({ ...stored, design: requested as StoryDesign });
        else
          setSettings((previous) => ({
            ...previous,
            design: requested as StoryDesign,
          }));
        sessionStorage.removeItem("wishfully:story:" + props.slug);
      } catch {
        setSettings((previous) => ({
          ...previous,
          design: requested as StoryDesign,
        }));
      }
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("story");
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search + url.hash,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [props.member, props.slug]);
  return (
    <div className={[styles.launcher, className].filter(Boolean).join(" ")}>
      <button
        className="secondary"
        ref={launcher}
        type="button"
        onClick={() => setOpen(true)}
      >
        <Icon name="download" /> Create a Story image
      </button>
      {open && (
        <StoryDialog
          key={`${props.slug}:${props.title}`}
          {...props}
          settings={settings}
          onChange={setSettings}
          onClose={() => {
            setOpen(false);
            launcher.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </div>
  );
}

function StoryDialog({
  slug,
  title,
  theme: wishlistTheme = "wishfully",
  onClose,
  settings,
  onChange,
  member,
  designAccess = { referrals: 0, unlocked: [] },
  unlock,
}: StoryProps & {
  onClose: () => void;
  settings: StorySettings;
  onChange: (settings: StorySettings) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const id = useId();
  const preview = useRef<HTMLDivElement>(null);
  const { design, text } = settings;
  const theme = settings.theme ?? wishlistTheme;
  const [attempt, setAttempt] = useState(0);
  const [assets, setAssets] = useState<Renderer | null>(null);
  const thumbnails = useMemo(
    () =>
      assets
        ? (Object.fromEntries(
            storyDesigns.map(({ id }) => [id, assets.thumbnail(id, theme)]),
          ) as Record<StoryDesign, string>)
        : null,
    [assets, theme],
  );
  const [result, setResult] = useState<{
    settings: StorySettings;
    theme: WishlistTheme;
    url: string;
    preview: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const textValid = isStoryTextValid(text);
  const exclusiveLocked = specialDesignLocked(design, designAccess.unlocked);
  const locked = designIsLocked(
    design,
    member,
    designAccess.unlocked,
    isFreeStoryDesign,
  );
  const ready =
    textValid &&
    result?.settings === settings &&
    result.theme === theme &&
    result.preview === locked
      ? result
      : null;
  const displayed = result?.preview === locked ? result : null;

  function changeText(key: keyof StoryText, value: string) {
    onChange({ ...settings, text: { ...text, [key]: value } });
  }

  useEffect(() => {
    const dialog = modal.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function prepare() {
      const { createStoryRenderer } = await import("./render-story");
      const renderer = await createStoryRenderer(
        slug,
        title,
        controller.signal,
      );
      if (!controller.signal.aborted) setAssets(renderer);
    }
    void prepare().catch((cause: unknown) => {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "The Story image could not load. Try again.",
        );
    });
    return () => controller.abort();
  }, [slug, title, attempt]);

  useEffect(() => {
    if (!assets || !textValid) return;
    let active = true;
    let url: string | undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => {
        void assets
          .render(settings.design, settings.text, theme, {
            preview: locked,
            signal: controller.signal,
          })
          .then((blob) => {
            if (!active) return;
            url = URL.createObjectURL(blob);
            setResult({ settings, theme, url, preview: locked });
          })
          .catch((cause: unknown) => {
            if (active)
              setError(
                cause instanceof Error
                  ? cause.message
                  : "The Story image could not be created. Please try again.",
              );
          });
      },
      isFreeStoryDesign(settings.design) ? 120 : 400,
    );
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [assets, settings, theme, textValid, locked]);

  return (
    <dialog
      ref={modal}
      className={styles.dialog}
      aria-labelledby={`${id}-heading`}
      aria-describedby={`${id}-description`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } =
          event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          event.currentTarget.close();
      }}
    >
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>MADE TO SHARE</p>
          <h2 id={`${id}-heading`} className={styles.heading}>
            Your wishlist, ready for Stories.
          </h2>
        </div>
        <button
          className={`secondary ${styles.close}`}
          type="button"
          aria-label="Close Story designer"
          onClick={() => modal.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className={styles.layout}>
        <div
          className={styles.previewArea}
          ref={preview}
          tabIndex={-1}
          aria-label="Your Story preview"
        >
          <div className={styles.previewInner}>
            <p className={styles.previewLabel}>YOUR STORY</p>
            {renderStoryPreview()}
            <p className={styles.dimensions}>
              {!textValid
                ? "Shorten the highlighted text to update your Story."
                : displayed && !ready && !error
                  ? "Updating your preview…"
                  : locked
                    ? "Preview QR only · Unlock this design to download"
                    : "1080 × 1920 PNG · Ready for Stories"}
            </p>
          </div>
        </div>
        <div className={styles.controls}>
          <p id={`${id}-description`} className={styles.description}>
            {exclusiveLocked
              ? "Preview the illustrated collection. Unlock it through referrals, or sign in for Christmas during the season."
              : locked
                ? "Try a design with your own words and colors. Sign in for free to download it with your wishlist QR."
                : "Choose a look, add your words, and make it yours. The QR opens your wishlist."}
          </p>
          <fieldset className={styles.choices}>
            <legend>Choose a design</legend>
            <div className={styles.options}>
              {(member
                ? storyDesigns
                : [...storyDesigns].sort(
                    (a, b) =>
                      Number(isFreeStoryDesign(b.id)) -
                      Number(isFreeStoryDesign(a.id)),
                  )
              ).map((option) => (
                <div key={option.id}>
                  <label className={styles.option}>
                    <input
                      type="radio"
                      aria-label={option.name}
                      name={`${id}-design`}
                      value={option.id}
                      aria-describedby={`${id}-${option.id}-description`}
                      checked={design === option.id}
                      onChange={() => {
                        setError("");
                        onChange({ ...settings, design: option.id });
                      }}
                    />
                    <span
                      className={styles.swatch}
                      style={{ background: option.colour }}
                    >
                      {thumbnails && (
                        <img
                          src={thumbnails[option.id]}
                          width={216}
                          height={384}
                          alt=""
                        />
                      )}
                    </span>
                    <span className={styles.optionName}>{option.name}</span>
                    {!isFreeStoryDesign(option.id) && (
                      <span className={styles.accountBadge}>
                        {designAccessLabel(option.id)}
                      </span>
                    )}
                    <span className={styles.optionStyle} aria-hidden="true">
                      {option.style === "illustrated"
                        ? "Illustrated"
                        : "Minimal"}
                    </span>
                  </label>
                  <span
                    id={`${id}-${option.id}-description`}
                    className={styles.choiceDescription}
                  >
                    {option.description}
                  </span>
                </div>
              ))}
            </div>
          </fieldset>
          <StoryThemeChoice
            design={design}
            theme={theme}
            onChange={(value) => onChange({ ...settings, theme: value })}
          />
          <div className={styles.personalize}>
            <div className={styles.sectionHeading}>
              <h3>Add your words.</h3>
              <button
                type="button"
                className={`secondary ${styles.reset}`}
                onClick={() =>
                  onChange({ ...settings, text: defaultStoryText })
                }
              >
                Reset text
              </button>
            </div>
            <p className={styles.fieldHint}>
              These labels only change your Story image.
            </p>
            <TextField
              fieldClassName={styles.textField}
              label="Occasion label (optional)"
              type="text"
              aria-label="Occasion label"
              value={text.label}
              maxLength={storyTextLimits.label}
              onChange={(event) => changeText("label", event.target.value)}
              placeholder="For my favourite people"
              aria-describedby={`${id}-label-help`}
            />
            <div
              className={styles.suggestions}
              aria-label="Occasion label ideas"
            >
              {storyLabelSuggestions.map((label) => (
                <button
                  type="button"
                  key={label}
                  className={`secondary ${styles.suggestion}`}
                  aria-pressed={text.label === label}
                  onClick={() => changeText("label", label)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className={styles.fieldHint} id={`${id}-label-help`}>
              Choose an idea or write your own. Clear it to hide the label.
            </p>
            <TextField
              fieldClassName={styles.textField}
              label="Story headline"
              type="text"
              aria-label="Story headline"
              value={text.headline}
              maxLength={storyTextLimits.headline}
              onChange={(event) => changeText("headline", event.target.value)}
              placeholder={title}
              aria-describedby={`${id}-headline-help`}
            />
            <p className={styles.fieldHint} id={`${id}-headline-help`}>
              Leave blank to use your wishlist name.
            </p>
            <TextField
              multiline
              fieldClassName={styles.textField}
              label="Personal note (optional)"
              aria-label="Personal note"
              value={text.note}
              maxLength={storyTextLimits.note}
              onChange={(event) => changeText("note", event.target.value)}
              rows={2}
              placeholder="Here are a few things I’d love this year."
            />
          </div>
          {error && (
            <div className={styles.error} role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setError("");
                  setAssets(null);
                  setResult(null);
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </button>
            </div>
          )}
          <details className={styles.instructions}>
            <summary>How to post your Story</summary>
            <p>
              Save the image, then add it to your Facebook or Instagram Story.
              If it opens in a new tab, save it to your photos.
            </p>
            <p>
              Add your wishlist link as a link sticker too, so friends on the
              same phone can tap to open it.
            </p>
            <Share path={`/wishlists/${slug}`} title={title} />
            <p className={styles.note}>
              Anyone with the QR or link can view and forward your wishlist. It
              will stop opening when your wishlist expires or is deleted.
            </p>
          </details>
        </div>
      </div>
      {renderDownloadActions()}
    </dialog>
  );

  function renderStoryPreview() {
    return (
      <div className={styles.preview} aria-busy={textValid && !ready && !error}>
        {displayed && !error ? (
          <img
            src={displayed.url}
            width={displayed.preview ? 432 : 1080}
            height={displayed.preview ? 768 : 1920}
            alt={`${storyDesigns.find((item) => item.id === displayed.settings.design)!.name} Story preview: ${displayed.settings.text.label}. ${displayed.settings.text.headline || title}. ${displayed.settings.text.note}. ${wishlistThemes[displayed.theme].name} colors. ${displayed.preview ? "Preview QR only. Sign in to download your Story." : "QR opens the public wishlist."}`}
          />
        ) : (
          <p role="status">
            {error
              ? "Preview unavailable"
              : !textValid
                ? "Shorten your text to see a preview."
                : "Preparing your Story…"}
          </p>
        )}
      </div>
    );
  }

  function renderDownloadActions() {
    return (
      <div className={styles.footer}>
        <button
          type="button"
          className={`secondary ${styles.previewButton}`}
          onClick={() => {
            modal.current?.scrollTo({ top: 0, behavior: "instant" });
            preview.current?.focus({ preventScroll: true });
          }}
        >
          See preview
        </button>
        <p className={styles.footerNote}>
          Made for your Story.
          <br />
          <span>
            {locked
              ? "Sign in for free to download."
              : "Free to download. Yours to share."}
          </span>
        </p>
        {exclusiveLocked ? (
          <p role="status">
            {design === "christmas"
              ? "Sign in during the Christmas season to download this design."
              : `Share your public wishlist link. Three new accounts publishing their first wishlist unlock all three collection designs. Progress: ${Math.min(designAccess.referrals, 3)} / 3.`}
          </p>
        ) : locked ? (
          <DesignGate
            compact
            name={storyDesigns.find((item) => item.id === design)!.name}
            intent={{ kind: "story", design }}
            unlock={unlock}
            beforeUnlock={() => {
              try {
                sessionStorage.setItem(
                  "wishfully:story:" + slug,
                  JSON.stringify(settings),
                );
              } catch {
                /* Optional draft only. */
              }
            }}
          />
        ) : (
          <button
            className={styles.download}
            type="button"
            disabled={!ready || !!error}
            onClick={() => {
              if (!ready || ready.preview) return;
              const link = document.createElement("a");
              link.href = ready.url;
              link.download = `wishfully-${design}-story.png`;
              document.body.append(link);
              link.click();
              link.remove();
            }}
          >
            <Icon name="download" /> Download Story PNG
          </button>
        )}
      </div>
    );
  }
}

function StoryThemeChoice({
  design,
  theme,
  onChange,
}: {
  design: string;
  theme: WishlistTheme;
  onChange: (value: WishlistTheme) => void;
}) {
  if (isSpecialDesign(design)) return null;
  return (
    <>
      <ThemePicker value={theme} onChange={onChange} />
      <p className={styles.fieldHint}>
        These colors only change this Story image. Your saved wishlist stays the
        same.
      </p>
    </>
  );
}
