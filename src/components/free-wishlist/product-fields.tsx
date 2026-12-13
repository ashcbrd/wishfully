"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Select } from "@/components/controls/select";
import { cashGiftCategories } from "@/domain/gift-categories";
import { GiftFields } from "@/components/gift-fields";
import type { FreeGift, WishlistAccess } from "@/domain/free-wishlist";
import {
  productAddress,
  type ProductPreviewResult,
} from "@/domain/product-import";
import { normalizeProductLink } from "@/domain/product-link";
import styles from "./product-fields.module.css";
import { TextField } from "@/components/controls/text-field";
import { textLimits } from "@/domain/text-limits";
import { FileField } from "@/components/controls/file";

export function WishlistProductFields({
  access,
  value,
  cash,
}: {
  access: WishlistAccess;
  value?: FreeGift;
  cash: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [fields, setFields] = useState({
    name: value?.name ?? "",
    price:
      value && value.price !== null && (!cash || value.price)
        ? String(value.price / 100)
        : "",
  });
  const [url, setUrl] = useState(value?.url ?? "");
  const [enabled, setEnabled] = useState(true);
  const [changed, setChanged] = useState(false);
  const [retry, setRetry] = useState(0);
  const [image, setImage] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const manual = useRef({
    name: Boolean(value?.name),
    price: value !== undefined,
    image: Boolean(value?.image_id),
  });
  const pending = useRef<AbortController | null>(null);
  const version = useRef(0);
  const accessKey = "id" in access ? access.id : access.token;
  const accountAccess = "id" in access;

  function cancel() {
    version.current++;
    pending.current?.abort();
    setLoading(false);
  }
  useEffect(() => {
    const form = root.current?.closest("form");
    const stop = () => {
      version.current++;
      pending.current?.abort();
      setLoading(false);
      setMessage("");
    };
    const reset = () => {
      version.current++;
      pending.current?.abort();
      setChanged(false);
      setImage("");
      setMessage("");
      setFailed(false);
      setLoading(false);
      // Form restores server-rejected submissions with wishfully:restore.
      setFields({
        name: value?.name ?? "",
        price:
          value &&
          value.price !== null &&
          (value.kind !== "cash" || value.price)
            ? String(value.price / 100)
            : "",
      });
      setUrl(value?.url ?? "");
      manual.current = {
        name: Boolean(value?.name),
        price: value !== undefined,
        image: Boolean(value?.image_id),
      };
    };
    const restore = () => {
      const name = form?.elements.namedItem("name");
      const price = form?.elements.namedItem("price");
      const link = root.current?.querySelector<HTMLInputElement>(
        "[data-product-link]",
      );
      const photo = form?.elements.namedItem("imported_image");
      const automatic = form?.elements.namedItem("product_autofill");
      if (
        name instanceof HTMLInputElement &&
        price instanceof HTMLInputElement &&
        link instanceof HTMLInputElement
      ) {
        setFields({ name: name.value, price: price.value });
        setUrl(link.value);
        if (photo instanceof HTMLInputElement) setImage(photo.value);
        if (automatic instanceof HTMLInputElement)
          setEnabled(automatic.checked);
        manual.current = { name: true, price: true, image: true };
      }
    };
    form?.addEventListener("reset", reset);
    form?.addEventListener("submit", stop);
    form?.addEventListener("wishfully:restore", restore);
    return () => {
      pending.current?.abort();
      form?.removeEventListener("reset", reset);
      form?.removeEventListener("submit", stop);
      form?.removeEventListener("wishfully:restore", restore);
    };
  }, [value]);

  useEffect(() => {
    if (!enabled || cash || !changed || !url.trim()) return;
    const address = productAddress(url);
    if (!address) return;
    const controller = new AbortController();
    pending.current = controller;
    const requestVersion = ++version.current;
    const timer = setTimeout(async () => {
      if (controller.signal.aborted || version.current !== requestVersion)
        return;
      setLoading(true);
      setFailed(false);
      setMessage("Looking for product details… You can keep typing.");
      try {
        const response = await fetch("/api/product-preview", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            access: accountAccess ? { id: accessKey } : { token: accessKey },
            url: address.url.href,
          }),
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(12_000),
          ]),
        });
        const result: ProductPreviewResult = await response.json();
        if (controller.signal.aborted || version.current !== requestVersion)
          return;
        if (!response.ok || !result.product) {
          setFailed(true);
          setMessage(
            result.message ||
              "We couldn’t get the details. You can enter them below.",
          );
          return;
        }
        const product = result.product;
        setFields((current) => ({
          name: manual.current.name
            ? current.name
            : (product.name ?? current.name),
          price: manual.current.price
            ? current.price
            : (product.price ?? current.price),
        }));
        if (!manual.current.image && product.image) setImage(product.image);
        setMessage(
          "Details added. Check the name, photo and estimated price before saving.",
        );
      } catch {
        if (!controller.signal.aborted && version.current === requestVersion) {
          setFailed(true);
          setMessage(
            "We couldn’t get the details. You can enter them below and add your own photo.",
          );
        }
      } finally {
        if (version.current === requestVersion) setLoading(false);
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, enabled, changed, cash, retry, accessKey, accountAccess]);

  return (
    <div ref={root}>
      {cash && (
        <Select
          name="category"
          label="Cash gift category"
          options={cashGiftCategories}
          defaultValue={value?.category}
        />
      )}
      <GiftFields
        value={value}
        simple
        cash={cash}
        nameInput={{
          value: fields.name,
          onChange: (event) => {
            manual.current.name = true;
            setFields((current) => ({ ...current, name: event.target.value }));
          },
        }}
        priceInput={{
          value: fields.price,
          onChange: (event) => {
            manual.current.price = true;
            setFields((current) => ({ ...current, price: event.target.value }));
          },
        }}
        photo={
          !cash && (
            <div className="wishlist-photo-field">
              <h4>
                {value?.image_id ? "Replace gift photo" : "Gift photo"}{" "}
                <span className="field-optional">(optional)</span>
              </h4>
              <FileField
                name="image"
                label="Upload gift photo"
                accept="image/jpeg,image/png,image/webp"
                compressPhoto
                onChange={() => {
                  manual.current.image = true;
                  setImage("");
                }}
              />
              <p className="subtle">
                JPEG, PNG or WebP, up to 20 MB. Choose a square crop before
                saving.
              </p>
            </div>
          )
        }
        productLink={
          <div hidden={cash} className={styles.importer}>
            <TextField
              label="Store link (optional)"
              id={id}
              name="url"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={textLimits.productLink}
              data-product-link
              disabled={cash}
              value={url}
              placeholder="Paste a Shopee, Lazada or TikTok Shop link"
              aria-describedby={id + "-help"}
              onChange={(event) => {
                cancel();
                setUrl(event.target.value);
                setChanged(true);
                setMessage("");
                setFailed(false);
                setFields((current) => ({
                  name: manual.current.name ? current.name : "",
                  price: manual.current.price ? current.price : "",
                }));
                if (!manual.current.image) setImage("");
              }}
              onBlur={() => setUrl(normalizeProductLink(url))}
            />
            <p id={id + "-help"} className="subtle">
              We’ll try to fill in the details. You can change anything or enter
              it yourself.
            </p>
            <label className="checkbox" hidden={!url.trim()}>
              <input
                type="checkbox"
                name="product_autofill"
                value="1"
                checked={enabled}
                onChange={(event) => {
                  cancel();
                  setEnabled(event.target.checked);
                  setChanged(true);
                  setMessage("");
                  setFailed(false);
                }}
              />
              Fill in product details automatically
            </label>
            <p
              className={styles.feedback}
              aria-live="polite"
              aria-busy={loading}
            >
              {message}
            </p>
            {failed && enabled && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  cancel();
                  setRetry((attempt) => attempt + 1);
                }}
              >
                Try again
              </button>
            )}
            {image && (
              <figure className={styles.photo}>
                <img
                  src={image}
                  alt="Imported product photo"
                  width={112}
                  height={112}
                />
                <figcaption>
                  This photo will be added when you save.
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      manual.current.image = true;
                      setImage("");
                    }}
                  >
                    Remove imported photo
                  </button>
                </figcaption>
              </figure>
            )}
            <input
              type="hidden"
              name="imported_image"
              value={image}
              disabled={cash}
            />
          </div>
        }
      />
    </div>
  );
}
