import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildEventCalendar, readEventImportResponse, toEventDraft, validateEventDraft } from "./event-import";

const draft = {
  name: "Makers' Night, Baltimore",
  description: "Demos; bring a project.\nDoors at six.",
  startDate: "2027-01-15",
  startTime: "18:30",
  endDate: "2027-01-15",
  endTime: "21:00",
  allDay: false,
  location: "22'10\" Workshop, Baltimore",
  eventType: "networking" as const,
  ticketUrl: "https://example.com/tickets",
  price: "$10",
  capacity: "80",
};

describe("event calendar files", () => {
  it("escapes text and includes the event and ticket details", () => {
    const calendar = buildEventCalendar(draft, {
      eventId: "event-123",
      eventUrl: "https://garflock.lovable.app/events/event-123",
      now: new Date("2026-12-09T04:00:00.000Z"),
    });
    assert.match(calendar, /BEGIN:VCALENDAR\r\n/);
    assert.match(calendar, /UID:event-123@garflock\.lovable\.app/);
    assert.match(calendar, /SUMMARY:Makers' Night\\, Baltimore/);
    const unfolded = calendar.replace(/\r\n /g, "");
    assert.match(unfolded, /DESCRIPTION:Demos\\; bring a project\.\\nDoors at six\.\\n\\nPrice: \$10\\n\\nTickets or information: https:\/\/example\.com\/tickets/);
    const start = new Date(2027, 0, 15, 18, 30).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = new Date(2027, 0, 15, 21, 0).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    assert.match(calendar, new RegExp(`DTSTART:${start}`));
    assert.match(calendar, new RegExp(`DTEND:${end}`));
    assert.match(calendar, /URL:https:\/\/garflock\.lovable\.app\/events\/event-123/);
    assert.ok(calendar.endsWith("END:VCALENDAR\r\n"));
  });

  it("uses an exclusive following day for all-day events", () => {
    const calendar = buildEventCalendar({ ...draft, allDay: true, startTime: "", endDate: "", endTime: "" }, {
      eventId: "all-day",
      eventUrl: "https://garflock.lovable.app/events/all-day",
      now: new Date("2026-12-09T04:00:00.000Z"),
    });
    assert.match(calendar, /DTSTART;VALUE=DATE:20270115/);
    assert.match(calendar, /DTEND;VALUE=DATE:20270116/);
    assert.doesNotMatch(calendar, /DTSTART:20270115/);
  });

  it("uses the start date when only an end time is provided", () => {
    const calendar = buildEventCalendar({ ...draft, endDate: "" }, {
      eventId: "same-day",
      eventUrl: "https://garflock.lovable.app/events/same-day",
      now: new Date("2026-12-09T04:00:00.000Z"),
    });
    const end = new Date(2027, 0, 15, 21, 0).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    assert.match(calendar, new RegExp(`DTEND:${end}`));
  });

  it("rejects missing required details instead of creating a misleading event", () => {
    assert.deepEqual(validateEventDraft({ ...draft, name: "", startTime: "" }), [
      "Add an event name.",
      "Add a valid start time, or choose all-day.",
    ]);
    assert.throws(() => buildEventCalendar({ ...draft, startDate: "2027-02-30" }, {
      eventId: "bad-date", eventUrl: "https://example.com",
    }), /valid start date/);
  });

  it("rejects a nonexistent local time instead of shifting it across a daylight-saving gap", () => {
    const previousTimezone = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      const errors = validateEventDraft({ ...draft, startDate: "2027-03-14", startTime: "02:30", endDate: "", endTime: "" });
      assert.ok(errors.some((error) => error.includes("start time doesn't exist")));
      assert.throws(() => buildEventCalendar({ ...draft, startDate: "2027-03-14", startTime: "02:30", endDate: "", endTime: "" }, {
        eventId: "dst-gap", eventUrl: "https://example.com",
      }), /start time doesn't exist/);
    } finally {
      if (previousTimezone === undefined) delete process.env.TZ;
      else process.env.TZ = previousTimezone;
    }
  });
});

describe("flyer reader replies", () => {
  const extracted = {
    name: "Open Studio",
    description: null,
    start_date: "2027-02-01",
    start_time: "17:00",
    end_date: null,
    end_time: null,
    all_day: false,
    location: "Baltimore",
    event_type: "exhibition",
    ticket_url: null,
    price: "Free",
    capacity: null,
    warnings: ["End time was not printed."],
  };

  it("reads the streamed result and ignores progress heartbeats", async () => {
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"type":"progress"}\n'));
        controller.enqueue(new TextEncoder().encode(`${JSON.stringify({ type: "result", event: extracted })}\n`));
        controller.close();
      },
    });
    const response = new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
    const result = toEventDraft(await readEventImportResponse(response));
    assert.equal(result.name, "Open Studio");
    assert.equal(result.startDate, "2027-02-01");
    assert.equal(result.price, "Free");
  });

  it("turns HTML failures into a useful error without discarding the photo", async () => {
    const response = new Response("<!DOCTYPE html><html></html>", { status: 502 });
    await assert.rejects(readEventImportResponse(response), /unreadable reply \(502\).*photo is still here/);
  });

  it("rejects an interrupted stream rather than showing an empty successful import", async () => {
    const response = new Response('{"type":"progress"}\n', { headers: { "Content-Type": "application/x-ndjson" } });
    await assert.rejects(readEventImportResponse(response), /disconnected before finishing/);
  });
});
