import { expect, it } from "vitest";
import { navigationProfile } from "../src/domain/profile";

it("projects only the first name and an approved public Google photo", () => {
  expect(
    navigationProfile({
      given_name: "  Mia Sofia ",
      full_name: "Other Person",
      avatar_url: "https://lh3.googleusercontent.com/a/photo=s96-c",
      email: "private@example.test",
      sub: "private-id",
    }),
  ).toEqual({
    firstName: "Mia",
    image: "https://lh3.googleusercontent.com/a/photo=s96-c",
  });
  expect(navigationProfile({ full_name: "Asther Louie Cabardo" })).toEqual({
    firstName: "Asther",
    image: null,
  });
  expect(navigationProfile({ name: "李 明" }).firstName).toBe("李");
  expect(
    navigationProfile({ given_name: " ", full_name: "A".repeat(100) })
      .firstName,
  ).toHaveLength(40);
  expect(navigationProfile({ email: "private@example.test" })).toEqual({
    firstName: "Account",
    image: null,
  });
});

it.each([
  "http://lh3.googleusercontent.com/a/photo",
  "https://lh3.googleusercontent.com.evil.test/photo",
  "https://127.0.0.1/photo",
  "https://lh3.googleusercontent.com:444/photo",
  "https://user:pass@lh3.googleusercontent.com/photo",
  "data:image/svg+xml,test",
  "https://lh3.googleusercontent.com/photo#fragment",
  "javascript:alert(1)",
])("does not use an untrusted profile image: %s", (avatar_url) => {
  expect(navigationProfile({ avatar_url }).image).toBeNull();
});
