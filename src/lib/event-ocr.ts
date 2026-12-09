import { en, type ParsedComponents } from "chrono-node";
import { emptyEventDraft, type EventDraft } from "./event-import";

const pad = (value: number) => String(value).padStart(2, "0");
const dateValue = (value: ParsedComponents) => `${value.get("year")}-${pad(value.get("month") ?? 1)}-${pad(value.get("day") ?? 1)}`;
const timeValue = (value: ParsedComponents) => `${pad(value.get("hour") ?? 0)}:${pad(value.get("minute") ?? 0)}`;

/** Conservative suggestions only: the original text remains available for review. */
export function eventDraftFromText(text: string, reference = new Date()): { draft: EventDraft; warnings: string[] } {
  const draft = emptyEventDraft();
  const warnings: string[] = [];
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  draft.name = lines[0] ?? "";
  draft.description = text.trim();
  const dates = en.strict.parse(text, reference, { forwardDate: true })
    .filter((result) => result.start.isCertain("month") && result.start.isCertain("day"));
  const date = dates[0];
  if (date) {
    const numeric = date.text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
    const ambiguous = numeric && Number(numeric[1]) <= 12 && Number(numeric[2]) <= 12 && numeric[1] !== numeric[2];
    if (ambiguous) warnings.push("The numeric date could mean day/month or month/day. Enter the correct date.");
    else {
      draft.startDate = dateValue(date.start);
      if (!date.start.isCertain("year")) warnings.push(`The year was not printed; ${date.start.get("year")} is suggested. Check it.`);
      const hasClearTime = date.start.isCertain("hour") && (date.start.isCertain("meridiem") || (date.start.get("hour") ?? 0) > 12 || date.start.get("hour") === 0);
      if (hasClearTime) {
        draft.startTime = timeValue(date.start);
        if (date.end?.isCertain("hour")) {
          draft.endDate = dateValue(date.end);
          draft.endTime = timeValue(date.end);
        }
      } else if (date.start.isCertain("hour")) warnings.push("Check whether the printed time is AM or PM; the time was left blank.");
      if (/\ball[ -]day\b/i.test(text)) {
        draft.allDay = true;
        draft.startTime = "";
        draft.endTime = "";
        if (date.end) draft.endDate = dateValue(date.end);
      }
    }
  }
  if (!draft.startDate) warnings.push("A clear event date wasn't found. Enter it before saving.");
  if (!draft.startTime && !draft.allDay) warnings.push("Enter the start time, or confirm that this is an all-day event.");
  if (dates.length > 1) warnings.push("More than one date was found. Check which date belongs to this event.");
  const venueIndex = lines.findIndex((line) => /^(?:venue|location|where)\s*:/i.test(line));
  if (venueIndex >= 0) {
    draft.location = lines[venueIndex].replace(/^(?:venue|location|where)\s*:\s*/i, "");
    const address = lines[venueIndex + 1];
    if (address && /^\d+\s+\S+/.test(address) && !/\b(?:am|pm)\b/i.test(address)) draft.location += `, ${address}`;
  }
  draft.ticketUrl = text.match(/https?:\/\/[^\s<>]+/i)?.[0]?.replace(/[.,;)]+$/, "") ?? "";
  draft.price = text.match(/\$\s*\d+(?:\.\d{2})?(?:\s*[-–]\s*\$?\d+(?:\.\d{2})?)?/)?.[0] ?? (/\bfree(?:\s+(?:admission|entry))?\b/i.test(text) ? "Free" : "");
  draft.capacity = text.match(/\bcapacity\s*:\s*(\d+)\b/i)?.[1] ?? "";
  warnings.push("Check the event name, venue, and other details against the photo; text reading can make mistakes.");
  return { draft, warnings };
}

export async function readFlyerLocally(image: string, signal: AbortSignal, onProgress: (message: string) => void) {
  onProgress("Preparing the free reader…");
  const { createWorker, PSM } = await import("tesseract.js");
  if (signal.aborted) throw new DOMException("Stopped", "AbortError");
  const root = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.origin).href;
  const worker = await createWorker("eng", 1, {
    workerPath: `${root}worker.min.js`, corePath: `${root}core`, langPath: `${root}lang`,
    logger: ({ status, progress }) => {
      if (!signal.aborted && status === "recognizing text") onProgress(`Reading text on this device… ${Math.round(progress * 100)}%`);
    },
  });
  let stop: (() => void) | undefined;
  try {
    if (signal.aborted) throw new DOMException("Stopped", "AbortError");
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const result = await new Promise<Awaited<ReturnType<typeof worker.recognize>>>((resolve, reject) => {
      stop = () => reject(new DOMException("Stopped", "AbortError"));
      signal.addEventListener("abort", stop, { once: true });
      worker.recognize(image).then(resolve, reject);
      if (signal.aborted) stop();
    });
    const text = result.data.text.trim();
    if (!text) throw new Error("No readable text was found. Try a sharper, straight-on photo or enter the details below.");
    return { text, ...eventDraftFromText(text) };
  } finally {
    if (stop) signal.removeEventListener("abort", stop);
    await worker.terminate();
  }
}