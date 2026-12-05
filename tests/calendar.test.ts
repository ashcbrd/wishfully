import { it, expect } from "vitest";
import { calendarEvent } from "../src/domain/calendar";
it("escapes calendar injection and folds UTF-8 lines without corrupting characters", () => {
  const value = calendarEvent(
    {
      id: "id",
      title: "Party\r\nEND:VEVENT",
      message: "🎁".repeat(50),
      location: "Manila, PH",
      starts_at: "2026-12-20T10:00:00Z",
    },
    new Date("2026-01-01T00:00:00Z"),
  );
  expect(
    value.split("\r\n").filter((line) => line === "END:VEVENT"),
  ).toHaveLength(1);
  expect(value).toContain("SUMMARY:Party\\nEND:VEVENT\r\n");
  expect(value).toContain("DTSTART:20261220T100000Z");
  for (const line of value.split("\r\n"))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(value).not.toContain("�");
});
