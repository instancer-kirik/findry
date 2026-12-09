import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.22";
import type {} from "../_shared/ai-gateway/models.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

const eventSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "description", "start_date", "start_time", "end_date", "end_time", "all_day", "location", "event_type", "ticket_url", "price", "capacity", "warnings"],
  properties: {
    name: { type: ["string", "null"] },
    description: { type: ["string", "null"] },
    start_date: { type: ["string", "null"], pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    start_time: { type: ["string", "null"], pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
    end_date: { type: ["string", "null"], pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    end_time: { type: ["string", "null"], pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
    all_day: { type: "boolean" },
    location: { type: ["string", "null"] },
    event_type: { type: "string", enum: ["concert", "exhibition", "workshop", "gallery", "festival", "networking", "other"] },
    ticket_url: { type: ["string", "null"] },
    price: { type: ["string", "null"] },
    capacity: { type: ["integer", "null"], minimum: 1 },
    warnings: { type: "array", items: { type: "string" } },
  },
} as const;

const instructions = `Read one event listing, flyer, poster, or screenshot. Extract only what is visible or clearly written. Never invent a venue, date, time, price, capacity, or link.
- Dates use YYYY-MM-DD and times use 24-hour HH:MM. Convert printed 12-hour times correctly.
- If only the year is missing, use the next occurrence relative to the supplied current date and add a warning that the year was inferred. If the date is ambiguous, leave it null and warn.
- If no end is printed, leave end_date and end_time null. all_day is true only when the listing explicitly indicates an all-day event or a date without any start time.
- location includes the venue and printed address, or the online platform/URL when it is an online event.
- ticket_url must be a complete printed HTTP(S) ticket, registration, or event information link; otherwise null. Do not construct URLs from partial text.
- price preserves the printed price, range, or "Free"; otherwise null. capacity is a printed numeric attendance limit only.
- description is a concise factual summary of printed details not captured elsewhere. warnings lists unclear or inferred details for the reviewer.
- event_type chooses the closest allowed category, defaulting to other.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST to read an event photo." }, 405);
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !anonKey) return json({ error: "The flyer reader is not configured." }, 500);
    const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
    const { data: authData } = await supabase.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
    if (!authData.user) return json({ error: "Sign in to import an event photo." }, 401);

    const { image, timezone } = await req.json();
    if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/i.test(image) || image.length > 8_000_000) {
      return json({ error: "Send a JPEG, PNG, or WebP photo under about 6 MB." }, 400);
    }
    const currentDate = new Date().toISOString().slice(0, 10);
    const safeTimezone = typeof timezone === "string" && timezone.length < 100 ? timezone : "the viewer's local timezone";
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions,
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: `Extract this event listing as JSON. Today's date is ${currentDate}. Printed times should be interpreted in ${safeTimezone} unless the listing states another timezone; mention that other timezone in warnings.` },
          { type: "input_image", image_url: image, detail: "high" },
        ],
      }],
      reasoning: { effort: "low" },
      text: { format: { type: "json_schema", name: "event_listing", schema: eventSchema, strict: true } },
    }, { signal: req.signal });

    const encoder = new TextEncoder();
    const body = new ReadableStream({
      async start(controller) {
        const send = (event: unknown) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        send({ type: "progress" });
        const heartbeat = setInterval(() => send({ type: "progress" }), 5000);
        try {
          let text = "";
          for await (const part of stream) {
            if (part.type === "response.output_text.delta") text += part.delta;
          }
          const parsed = JSON.parse(text);
          send({ type: "result", event: parsed });
          console.info("event-photo-import completed", { runId: stream.runId });
        } catch (error) {
          const failure = error as { message?: string; name?: string };
          console.error("event-photo-import failed", { runId: stream.runId, errorType: failure.name });
          const message = error instanceof GatewayError
            ? "The flyer reader couldn't finish. Try again or enter the event details manually."
            : "The flyer reader returned an invalid event. Try a clearer photo or enter the details manually.";
          send({ type: "error", error: message });
        } finally {
          clearInterval(heartbeat);
          controller.close();
        }
      },
    });
    return new Response(body, {
      headers: { ...corsHeaders, "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError" || (error as Error)?.name === "CancelledError") {
      return json({ error: "Flyer reading stopped." }, 499);
    }
    console.error("event-photo-import request failed", { errorType: (error as Error)?.name });
    if (error instanceof GatewayError) {
      return json({ error: "The flyer reader is unavailable right now. Try again or enter the details manually." }, error.httpStatus ?? 502);
    }
    return json({ error: "Couldn't read that request. Choose a photo and try again." }, 400);
  }
});
