import { z } from "zod";

export const extractedEventSchema = z.object({
  name: z.string().nullable(),
  description: z.string().nullable(),
  start_date: z.string().nullable(),
  start_time: z.string().nullable(),
  end_date: z.string().nullable(),
  end_time: z.string().nullable(),
  all_day: z.boolean(),
  location: z.string().nullable(),
  event_type: z.enum(["concert", "exhibition", "workshop", "gallery", "festival", "networking", "other"]),
  ticket_url: z.string().nullable(),
  price: z.string().nullable(),
  capacity: z.number().int().positive().nullable(),
  warnings: z.array(z.string()),
}).strict();

export type ExtractedEvent = z.infer<typeof extractedEventSchema>;

export type EventDraft = {
  name: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  allDay: boolean;
  location: string;
  eventType: ExtractedEvent["event_type"];
  ticketUrl: string;
  price: string;
  capacity: string;
};

export const emptyEventDraft = (): EventDraft => ({
  name: "",
  description: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  allDay: false,
  location: "",
  eventType: "other",
  ticketUrl: "",
  price: "",
  capacity: "",
});

export function toEventDraft(extracted: ExtractedEvent): EventDraft {
  return {
    name: extracted.name ?? "",
    description: extracted.description ?? "",
    startDate: extracted.start_date ?? "",
    startTime: extracted.start_time ?? "",
    endDate: extracted.end_date ?? "",
    endTime: extracted.end_time ?? "",
    allDay: extracted.all_day,
    location: extracted.location ?? "",
    eventType: extracted.event_type,
    ticketUrl: extracted.ticket_url ?? "",
    price: extracted.price ?? "",
    capacity: extracted.capacity?.toString() ?? "",
  };
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function localDate(date: string, time?: string): Date | null {
  if (!DATE_PATTERN.test(date) || (time !== undefined && !TIME_PATTERN.test(time))) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = (time ?? "00:00").split(":").map(Number);
  const value = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (value.getFullYear() !== year || value.getMonth() !== month - 1 || value.getDate() !== day) return null;
  // JavaScript otherwise silently moves nonexistent daylight-saving times forward.
  if (time !== undefined && (value.getHours() !== hours || value.getMinutes() !== minutes)) return null;
  return value;
}

export function validateEventDraft(draft: EventDraft): string[] {
  const errors: string[] = [];
  const validStartDate = localDate(draft.startDate) !== null;
  if (!draft.name.trim()) errors.push("Add an event name.");
  if (!validStartDate) errors.push("Add a valid start date.");
  if (!draft.allDay && !TIME_PATTERN.test(draft.startTime)) errors.push("Add a valid start time, or choose all-day.");
  if (!draft.allDay && validStartDate && TIME_PATTERN.test(draft.startTime) && !localDate(draft.startDate, draft.startTime)) {
    errors.push("That start time doesn't exist in this device's timezone because of a daylight-saving change. Choose another time.");
  }
  if (draft.endDate && !localDate(draft.endDate)) errors.push("Add a valid end date.");
  const effectiveEndDate = draft.endDate || (!draft.allDay && draft.endTime ? draft.startDate : "");
  if (!draft.allDay && effectiveEndDate && !TIME_PATTERN.test(draft.endTime)) errors.push("Add an end time, or clear the end date.");
  if (!draft.allDay && effectiveEndDate && localDate(effectiveEndDate) && TIME_PATTERN.test(draft.endTime) && !localDate(effectiveEndDate, draft.endTime)) {
    errors.push("That end time doesn't exist in this device's timezone because of a daylight-saving change. Choose another time.");
  }
  if (draft.ticketUrl && !/^https?:\/\//i.test(draft.ticketUrl)) errors.push("Ticket links must start with http:// or https://.");
  if (draft.capacity && (!/^\d+$/.test(draft.capacity) || Number(draft.capacity) < 1)) errors.push("Capacity must be a positive whole number.");

  const start = localDate(draft.startDate, draft.allDay ? undefined : draft.startTime);
  const end = effectiveEndDate ? localDate(effectiveEndDate, draft.allDay ? undefined : draft.endTime) : null;
  if (start && end && end < start) errors.push("The end must be after the start.");
  return errors;
}

export function eventTimestamps(draft: EventDraft): { start: Date; end: Date | null } {
  const start = localDate(draft.startDate, draft.allDay ? undefined : draft.startTime);
  if (!start) throw new Error("A valid start date and time are required.");
  const effectiveEndDate = draft.endDate || (!draft.allDay && draft.endTime ? draft.startDate : "");
  const end = effectiveEndDate
    ? localDate(effectiveEndDate, draft.allDay ? undefined : draft.endTime)
    : null;
  if (effectiveEndDate && !end) throw new Error("A valid end date and time are required.");
  return { start, end };
}

export function eventDescription(draft: EventDraft): string {
  const details = [draft.description.trim()];
  if (draft.price.trim()) details.push(`Price: ${draft.price.trim()}`);
  if (draft.ticketUrl.trim()) details.push(`Tickets or information: ${draft.ticketUrl.trim()}`);
  return details.filter(Boolean).join("\n\n");
}

function parseResponseJson(text: string, status: number): unknown {
  try { return JSON.parse(text); }
  catch { throw new Error(`The flyer reader returned an unreadable reply (${status}). Your photo is still here.`); }
}

export async function readEventImportResponse(response: Response): Promise<ExtractedEvent> {
  const fallback = "The flyer reader returned an unreadable reply. Your photo is still here.";
  const validate = (value: unknown): ExtractedEvent => {
    const body = value as { event?: unknown; error?: string };
    if (body?.error) throw new Error(body.error);
    const parsed = extractedEventSchema.safeParse(body?.event ?? body);
    if (!parsed.success) throw new Error(fallback);
    return parsed.data;
  };

  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    const text = await response.text();
    if (!text.trim()) throw new Error(fallback);
    const body = parseResponseJson(text, response.status) as { error?: string };
    if (!response.ok || body?.error) throw new Error(body?.error || `Couldn't read the flyer (${response.status}).`);
    return validate(body);
  }
  if (!response.body) throw new Error(fallback);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      if (done && pending.trim()) lines.push(pending);
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = parseResponseJson(line, response.status) as { type?: string; error?: string };
        if (event.type === "error") throw new Error(event.error || "Couldn't read the flyer.");
        if (event.type === "result") return validate(event);
      }
      if (done) throw new Error("The flyer reader disconnected before finishing. Your photo is still here.");
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const escapeIcs = (value: string) => value
  .replace(/\\/g, "\\\\")
  .replace(/;/g, "\\;")
  .replace(/,/g, "\\,")
  .replace(/\r?\n/g, "\\n");

function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let limit = 74;
  for (const character of line) {
    if (encoder.encode(current + character).length > limit && current) {
      lines.push(current);
      current = character;
      limit = 73; // Continuation lines begin with one required space.
    } else {
      current += character;
    }
  }
  lines.push(current);
  return lines.join("\r\n ");
}

const utcIcs = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const dateIcs = (date: string) => date.replace(/-/g, "");
function nextCalendarDay(date: string): string {
  const value = localDate(date);
  if (!value) throw new Error("A valid calendar date is required.");
  value.setDate(value.getDate() + 1);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export function buildEventCalendar(draft: EventDraft, options: { eventId: string; eventUrl: string; now?: Date }): string {
  const errors = validateEventDraft(draft);
  if (errors.length) throw new Error(errors[0]);
  const now = options.now ?? new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Garflock//Event Import//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcs(options.eventId)}@garflock.lovable.app`,
    `DTSTAMP:${utcIcs(now)}`,
    `SUMMARY:${escapeIcs(draft.name.trim())}`,
    `DESCRIPTION:${escapeIcs(eventDescription(draft))}`,
    `LOCATION:${escapeIcs(draft.location.trim())}`,
    `URL:${escapeIcs(options.eventUrl)}`,
    "STATUS:CONFIRMED",
  ];

  if (draft.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${dateIcs(draft.startDate)}`);
    lines.push(`DTEND;VALUE=DATE:${dateIcs(nextCalendarDay(draft.endDate || draft.startDate))}`);
  } else {
    const { start, end } = eventTimestamps(draft);
    lines.push(`DTSTART:${utcIcs(start)}`);
    if (end) lines.push(`DTEND:${utcIcs(end)}`);
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

export function downloadEventCalendar(draft: EventDraft, eventId: string, origin: string): void {
  const eventUrl = `${origin}/events/${eventId}`;
  const blob = new Blob([buildEventCalendar(draft, { eventId, eventUrl })], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${draft.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "event"}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
