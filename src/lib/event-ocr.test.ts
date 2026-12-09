import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { eventDraftFromText } from "./event-ocr";

const reference = new Date(2026, 11, 9);
describe("free flyer text suggestions", () => {
  it("fills a printed event date, time range, price, venue and link without AI", () => {
    const text = "COMMUNITY NOISE NIGHT\nFriday January 15, 2027\n6:30 PM - 9 PM\nVenue: Baltimore Hackerspace\n2222 Maryland Ave, Baltimore\n$10\nCapacity: 80\nhttps://example.com/tickets";
    const { draft } = eventDraftFromText(text, reference);
    assert.equal(draft.name, "COMMUNITY NOISE NIGHT");
    assert.equal(draft.startDate, "2027-01-15");
    assert.equal(draft.startTime, "18:30");
    assert.equal(draft.endDate, "2027-01-15");
    assert.equal(draft.endTime, "21:00");
    assert.equal(draft.location, "Baltimore Hackerspace, 2222 Maryland Ave, Baltimore");
    assert.equal(draft.price, "$10");
    assert.equal(draft.capacity, "80");
    assert.equal(draft.ticketUrl, "https://example.com/tickets");
    assert.equal(draft.description, text);
  });
  it("flags a year inferred from the next occurrence", () => {
    const result = eventDraftFromText("Open Studio\nJanuary 15\n7 PM", reference);
    assert.equal(result.draft.startDate, "2027-01-15");
    assert.ok(result.warnings.some((warning) => warning.includes("year was not printed")));
  });
  it("leaves an ambiguous numeric date blank", () => {
    const result = eventDraftFromText("Open Studio\n01/02/2027\n7 PM", reference);
    assert.equal(result.draft.startDate, "");
    assert.ok(result.warnings.some((warning) => warning.includes("day/month")));
  });
  it("does not turn missing dates or times into invented all-day events", () => {
    const { draft } = eventDraftFromText("Open Studio\nVenue: Workshop", reference);
    assert.equal(draft.startDate, "");
    assert.equal(draft.startTime, "");
    assert.equal(draft.allDay, false);
    assert.equal(draft.capacity, "");
  });
  it("recognizes explicitly printed all-day events", () => {
    const { draft } = eventDraftFromText("Open Studio\nJanuary 15, 2027\nAll-day\nFree admission", reference);
    assert.equal(draft.startDate, "2027-01-15");
    assert.equal(draft.allDay, true);
    assert.equal(draft.price, "Free");
  });
});