"use client";

import { Select } from "@/components/controls/select";
import { ColorField } from "@/components/controls/color";
import { FileField } from "@/components/controls/file";

import { BrandSymbol } from "./icons/brand-symbol";
import Link from "next/link";
import { Icon } from "./icons/icon";
import { uploadMedia } from "@/app/events/media-actions";
import { draftArtwork } from "./draft-storage";
import { useEffect, useRef, useState } from "react";
import type { Result } from "@/app/forms";
import { Form } from "@/app/forms";
import { createEvent } from "@/app/actions";
import { EventFields } from "./event-fields";
const KEY = "wishlist-event-draft-v1";
export function Draft() {
  const container = useRef<HTMLDivElement>(null);
  const [uploadVersion, setUploadVersion] = useState(0);
  const [artwork, setArtwork] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<Record<
    string,
    string | boolean
  > | null>(null);
  useEffect(() => {
    let objectUrl: string | undefined;
    draftArtwork()
      .then((file) => {
        if (file) {
          objectUrl = URL.createObjectURL(file);
          setArtwork(objectUrl);
        }
      })
      .catch(() =>
        setNotice("Artwork storage unavailable. Keep your original file."),
      );
    try {
      const raw = localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : { draft_key: crypto.randomUUID() };
      if (!data.draft_key) data.draft_key = crypto.randomUUID();
      container.current
        ?.querySelectorAll<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >("input,textarea,select")
        .forEach((el) => {
          if (el instanceof HTMLInputElement && el.type === "file") return;
          const v = data[el.name];
          if (v !== undefined) {
            if (el instanceof HTMLInputElement && el.type === "checkbox")
              el.checked = v === true;
            else el.value = String(v);
          }
        });
      container.current?.dispatchEvent(
        new Event("wishfully:restore", { bubbles: true }),
      );
    } catch {
      queueMicrotask(() =>
        setNotice(
          "Browser draft storage is unavailable. Keep this page open until saved.",
        ),
      );
    }
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);
  function save() {
    const data: Record<string, string | boolean> = {};
    container.current
      ?.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >("input,textarea,select")
      .forEach((el) => {
        if (el instanceof HTMLInputElement && el.type === "file") return;
        data[el.name] =
          el instanceof HTMLInputElement && el.type === "checkbox"
            ? el.checked
            : el.value;
      });
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      setNotice("Draft could not be stored in this browser.");
    }
    return data;
  }
  async function submit(state: Result, data: FormData) {
    const result = await createEvent(state, data);
    if (result.success && result.link) {
      let file: File | undefined;
      try {
        file = await draftArtwork();
      } catch {
        setNotice(
          "Browser artwork storage unavailable. Upload the original from your event page.",
        );
      }
      if (file) {
        const form = new FormData();
        form.set("image", file);
        form.set("position", "centre");
        const upload = await uploadMedia(
          result.link.slice("/events/".length),
          {},
          form,
        );
        if (upload.error)
          return {
            error:
              "Event saved, but artwork upload failed. Your browser copy is preserved. Retry saving or upload from the event page.",
            link: result.link,
          };
        await draftArtwork(null);
      }
      try {
        localStorage.removeItem(KEY);
      } catch {
        setNotice("Saved to your account; browser copy could not be cleared.");
      }
    }
    return result;
  }
  return (
    <div ref={container} onInput={save} className="draft-layout">
      <div className="draft-main">
        <p className="subtle">
          Your draft stays in this browser until you save it to your account.
          Your 30 days of free hosting begin when you publish.
        </p>
        <Form action={submit} label="Save to my account">
          <input type="hidden" name="draft_key" />
          <EventFields />
          <fieldset className="form-section">
            <legend>Invitation design</legend>
            <div className="field-grid">
              <div className="wf-field">
                Template
                <Select
                  name="template"
                  defaultValue="classic-v1"
                  label={"Template"}
                  options={[
                    { value: "classic-v1", label: "Classic" },
                    { value: "minimal-v1", label: "Minimal" },
                  ]}
                />
              </div>
              <div className="wf-field">
                Font
                <Select
                  name="font_preset"
                  defaultValue="system"
                  label={"Font"}
                  options={[
                    { value: "system", label: "Clean sans" },
                    { value: "serif", label: "Serif" },
                    { value: "rounded", label: "Rounded sans" },
                  ]}
                />
              </div>
              <div className="wf-field">
                Accent
                <ColorField
                  name="accent"
                  defaultValue="#702d44"
                  label={"Accent"}
                />
              </div>
            </div>
          </fieldset>
        </Form>
        <div className="artwork-upload">
          <div className="wf-field">
            Your invitation image (optional)
            <FileField
              key={uploadVersion}
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) {
                  setNotice("Choose an image up to 5 MB.");
                  return;
                }
                try {
                  await draftArtwork(file);
                  if (artwork) URL.revokeObjectURL(artwork);
                  setArtwork(URL.createObjectURL(file));
                } catch {
                  setNotice(
                    "Artwork could not be saved in this browser. Keep the original file.",
                  );
                }
              }}
              label={"Your invitation image (optional)"}
            />
          </div>
          {artwork && (
            <img src={artwork} width={240} alt="Saved invitation artwork" />
          )}
        </div>
        <div className="draft-actions">
          <button
            className="secondary"
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem(KEY);
              } catch {
                setNotice("Browser storage unavailable.");
              }
              container.current?.querySelector("form")?.reset();
              const key =
                container.current?.querySelector<HTMLInputElement>(
                  "[name=draft_key]",
                );
              if (key) key.value = crypto.randomUUID();
              void draftArtwork(null).catch(() =>
                setNotice("Unable to clear artwork storage."),
              );
              if (artwork) URL.revokeObjectURL(artwork);
              setArtwork(null);
              setUploadVersion((version) => version + 1);
              setPreview(null);
            }}
          >
            Start a new draft
          </button>
          <button
            type="button"
            onClick={() => setPreview(preview ? null : save())}
          >
            Preview invitation
          </button>
        </div>
        {notice && <p role="alert">{notice}</p>}
      </div>
      <aside className="draft-aside">
        <div className="draft-aside-inner">
          <p className="eyebrow">YOUR INVITATION, YOUR WAY</p>
          {preview ? (
            <section
              aria-label="Draft preview"
              className={
                "invitation " +
                String(preview.template) +
                " font-" +
                String(preview.font_preset)
              }
              style={{ borderColor: String(preview.accent) }}
            >
              {artwork && (
                <img src={artwork} alt="Invitation artwork preview" />
              )}
              <h2>{String(preview.title || "Your celebration")}</h2>
              <p>{String(preview.message ?? "")}</p>
              <p>{String(preview.location ?? "")}</p>
            </section>
          ) : (
            <div
              className="invitation-specimen"
              aria-label="Example invitation"
            >
              <BrandSymbol name="envelope" size={64} />
              <p className="eyebrow">YOU’RE INVITED</p>
              <h2>
                A day for
                <br />
                your favourite people.
              </h2>
              <div className="specimen-rule" />
              <p>
                Your occasion. Your details.
                <br />A little something to look forward to.
              </p>
              <span className="subtle">Your preview will appear here.</span>
            </div>
          )}
          <div className="draft-guide">
            <h3>Choose which invitation to send.</h3>
            <p>
              <Icon name="envelope" />
              <span>
                <strong>Invitation only</strong>Event details and RSVP, without
                gift ideas.
              </span>
            </p>
            <p>
              <Icon name="gift" />
              <span>
                <strong>Invitation + wishlist</strong>Event details, RSVP and
                gifts guests can reserve. Available when you add a wishlist.
              </span>
            </p>
            <p className="subtle">
              <Link href="/login" target="_blank" rel="noopener">
                Sign in or create a free host account
              </Link>{" "}
              in a new tab when you’re ready to save. Your draft will stay here.
            </p>
            <p className="subtle">
              Your guests do not need an account. Your dashboard does not show
              who reserved a gift.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
