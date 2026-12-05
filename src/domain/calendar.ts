const escape = (s: string) =>
  s
    .replaceAll("\\", "\\\\")
    .replaceAll("\r", "")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
function fold(line: string) {
  const parts: string[] = [];
  let part = "";
  for (const char of line) {
    if (new TextEncoder().encode(part + char).length > 73) {
      parts.push(part);
      part = " " + char;
    } else part += char;
  }
  parts.push(part);
  return parts.join("\r\n");
}
export function calendarEvent(
  event: {
    id: string;
    title: string;
    starts_at: string;
    location: string;
    message: string;
  },
  stamp = new Date(),
) {
  const time = (value: Date) =>
    value
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wishlist App//Invitations//EN",
      "BEGIN:VEVENT",
      "UID:" + escape(event.id) + "@wishlist.local",
      "DTSTAMP:" + time(stamp),
      "DTSTART:" + time(new Date(event.starts_at)),
      "SUMMARY:" + escape(event.title),
      "LOCATION:" + escape(event.location),
      "DESCRIPTION:" + escape(event.message),
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
