// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, createElement, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { FieldDetails } from "../src/components/controls/field-details";
import { TextField } from "../src/components/controls/text-field";
import { FormSurface } from "../src/components/controls/form-surface";
import { useFormDraft } from "../src/components/controls/form-draft";
import { Form } from "../src/app/forms";
import { FormSuccessContext } from "../src/components/controls/form-success";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

let root: Root;
let container: HTMLDivElement;
const saved = vi.fn();
function field() {
  return container.querySelector<HTMLInputElement>("input")!;
}
function form() {
  return container.querySelector("form")!;
}
async function fill(value: string) {
  await act(async () => {
    field().value = value;
    field().dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function submit() {
  await act(async () => {
    form().dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
}
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  saved.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () =>
    root.render(
      createElement(
        FormSurface,
        {
          onSubmit: (event) => {
            event.preventDefault();
            saved();
          },
        },
        createElement(TextField, {
          label: "Wishlist name",
          name: "title",
          required: true,
          maxLength: 120,
        }),
      ),
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps long pasted text, blocks saving, and clears the error after correction", async () => {
  await fill("a".repeat(121));
  expect(field().hasAttribute("maxlength")).toBe(false);
  expect(field().value).toHaveLength(121);
  expect(container.textContent).toContain("121 / 120 characters");
  expect(field().getAttribute("aria-describedby")).toContain("-count");
  await submit();
  expect(saved).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "Wishlist name must be 120 characters or fewer.",
  );
  expect(document.activeElement).toBe(field());
  await fill("a".repeat(120));
  expect(field().getAttribute("aria-invalid")).not.toBe("true");
  expect(container.querySelector('[role="alert"]')).toBeNull();
  await submit();
  expect(saved).toHaveBeenCalledOnce();
});

it("rejects whitespace-only required values and preserves optional whitespace", async () => {
  await fill(" \n ");
  await submit();
  expect(saved).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Wishlist name cannot be blank.");
  await fill("  Good name  ");
  await submit();
  expect(saved).toHaveBeenCalledOnce();
  expect(container.textContent).toContain("9 / 120 characters");
});

it.each([
  [{ success: "Saved." }, true],
  [{ error: "Please try again." }, false],
  [{ success: "Saved, but the photo needs attention.", keepOpen: true }, false],
] as const)(
  "only finishes an edit after a complete successful save: %j",
  async (result, finishes) => {
    const finish = vi.fn();
    await act(async () =>
      root.render(
        createElement(
          FormSuccessContext,
          { value: finish },
          createElement(Form, { action: async () => result }),
        ),
      ),
    );
    await submit();
    expect(finish).toHaveBeenCalledTimes(finishes ? 1 : 0);
    if (!finishes)
      expect(container.textContent).toContain(Object.values(result)[0]);
  },
);

it("refreshes counts and validity after reset and server-error restoration", async () => {
  await fill("a".repeat(121));
  await act(async () => {
    form().reset();
    await vi.advanceTimersByTimeAsync(20);
  });
  expect(container.textContent).toContain("0 / 120 characters");
  await act(async () => {
    field().value = "Restored";
    form().dispatchEvent(new Event("wishfully:restore"));
    await vi.advanceTimersByTimeAsync(20);
  });
  expect(container.textContent).toContain("8 / 120 characters");
  expect(field().validity.valid).toBe(true);
});

it("checks programmatically assigned text again at submit time", async () => {
  field().value = "a".repeat(121);
  await submit();
  expect(saved).not.toHaveBeenCalled();
  expect(field().validity.customError).toBe(true);
});

it("refreshes a controlled field after autofill or resetting Story text", async () => {
  const render = (value: string) =>
    act(async () =>
      root.render(
        createElement(TextField, {
          label: "Gift name",
          maxLength: 150,
          value,
          onChange: () => {},
        }),
      ),
    );
  await render("Imported headphones");
  expect(container.textContent).toContain("19 / 150 characters");
  await render("a".repeat(151));
  expect(field().validity.customError).toBe(true);
  await render("");
  expect(field().validity.valid).toBe(true);
  expect(container.textContent).toContain("0 / 150 characters");
});

it("retains an overlong saved draft and validates it instead of silently shortening it", async () => {
  function Draft() {
    const ref = useRef<HTMLFormElement>(null);
    useFormDraft(ref, { key: "validation-test", fields: ["title"] });
    return createElement(
      FormSurface,
      { ref },
      createElement(TextField, {
        label: "Wishlist name",
        name: "title",
        maxLength: 120,
      }),
    );
  }
  sessionStorage.setItem(
    "validation-test",
    JSON.stringify({ title: "a".repeat(2100) }),
  );
  await act(async () => {
    root.render(createElement(Draft));
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20);
  });
  expect(field().value).toHaveLength(2100);
  expect(container.textContent).toContain("2,100 / 120 characters");
  expect(field().validity.customError).toBe(true);
});

it("reveals a collapsed optional section before focusing its invalid field", async () => {
  await act(async () =>
    root.render(
      createElement(
        FormSurface,
        {},
        createElement(
          FieldDetails,
          { label: "Add details" },
          createElement(TextField, {
            label: "Note",
            name: "notes",
            maxLength: 3,
          }),
        ),
      ),
    ),
  );
  await fill("Too long");
  expect(container.querySelector("details")!.open).toBe(false);
  await submit();
  expect(container.querySelector("details")!.open).toBe(true);
  expect(document.activeElement).toBe(field());
  expect(container.querySelector('[role="alert"]')).toBeTruthy();
});

it("reveals restored optional text and keeps it when the section is collapsed", async () => {
  await act(async () =>
    root.render(
      createElement(
        "form",
        {},
        createElement(
          FieldDetails,
          { label: "Add details" },
          createElement(TextField, {
            label: "Note",
            name: "notes",
            maxLength: 100,
          }),
        ),
      ),
    ),
  );
  await act(async () => {
    field().value = "My saved note";
    form().dispatchEvent(new Event("wishfully:restore"));
  });
  const details = container.querySelector("details")!;
  expect(details.open).toBe(true);
  details.open = false;
  expect(new FormData(form()).get("notes")).toBe("My saved note");
});

it("saves current draft fields after a gift form remount without persisting payment details", async () => {
  function Draft({ revision }: { revision: number }) {
    const ref = useRef<HTMLFormElement>(null);
    useFormDraft(ref, {
      key: "gift-draft-test",
      fields: ["name", "url", "price", "kind"],
    });
    return createElement(
      "form",
      { ref },
      createElement(
        "div",
        { key: revision },
        createElement("input", { name: "name", type: "text" }),
        createElement("input", { name: "url", type: "url" }),
        createElement("input", { name: "price", type: "number" }),
        createElement("input", {
          name: "kind",
          type: "hidden",
          defaultValue: "item",
        }),
        createElement("input", {
          name: "account",
          type: "text",
          defaultValue: "private-receiving-details",
        }),
      ),
    );
  }
  await act(async () => root.render(createElement(Draft, { revision: 1 })));
  await fill("First gift");
  await act(async () => root.render(createElement(Draft, { revision: 2 })));
  await act(async () => {
    container.querySelector<HTMLInputElement>('[name="url"]')!.value =
      "https://example.com/gift";
    container.querySelector<HTMLInputElement>('[name="price"]')!.value = "200";
  });
  await fill("Next gift");
  expect(JSON.parse(sessionStorage.getItem("gift-draft-test")!)).toEqual({
    name: "Next gift",
    url: "https://example.com/gift",
    price: "200",
    kind: "item",
  });
});

it.each([false, true])(
  "keeps completion feedback and focus after controls disappear (upload warning: %s)",
  async (warning) => {
    function Workflow() {
      const [completed, setCompleted] = useState(false);
      return createElement(
        "div",
        {},
        createElement(
          Form,
          {
            completed,
            focusOnSuccess: true,
            draft: { key: "completion-draft", fields: ["title"] },
            action: async () => {
              setCompleted(true);
              return {
                success: warning
                  ? "Gift saved. Upload the QR again."
                  : "Gift saved.",
                focus: warning ? undefined : "saved-result",
              };
            },
          },
          createElement(TextField, {
            name: "title",
            label: "Gift name",
            maxLength: 150,
          }),
        ),
        completed &&
          createElement(
            "section",
            { id: "saved-result", tabIndex: -1 },
            "Your gifts",
          ),
      );
    }
    await act(async () => root.render(createElement(Workflow)));
    await fill("My gift");
    expect(sessionStorage.getItem("completion-draft")).toContain("My gift");
    await submit();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(container.querySelector("button")).toBeNull();
    expect(form().hidden).toBe(false);
    expect(sessionStorage.getItem("completion-draft")).toBeNull();
    expect(document.activeElement).toBe(
      container.querySelector(warning ? '[role="status"]' : "#saved-result"),
    );
  },
);
