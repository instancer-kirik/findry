import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  CircleAlert,
  Download,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  ScanLine,
  Sparkles,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/layout/Layout";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  downloadEventCalendar,
  emptyEventDraft,
  eventDescription,
  eventTimestamps,
  readEventImportResponse,
  toEventDraft,
  validateEventDraft,
  type EventDraft,
} from "@/lib/event-import";
import { eventDraftFromText, readFlyerLocally } from "@/lib/event-ocr";
import { requestPhotoFunction } from "@/lib/photo-function";

const EVENT_TYPES = ["concert", "exhibition", "workshop", "gallery", "festival", "networking", "other"] as const;

function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(objectUrl);
      if (!context) {
        reject(new Error("Couldn't prepare that photo. Try a screenshot instead."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Couldn't open that image. Choose a JPEG, PNG, or WebP photo."));
    };
    image.src = objectUrl;
  });
}

export default function EventPhotoImport() {
  const { user, loading: authLoading } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<{ id: number; controller: AbortController } | null>(null);
  const sequenceRef = useRef(0);
  const [photo, setPhoto] = useState("");
  const [draft, setDraft] = useState<EventDraft>(emptyEventDraft);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState("");
  const [readText, setReadText] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: string; draft: EventDraft } | null>(null);

  useEffect(() => () => requestRef.current?.controller.abort(), []);

  const update = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const readImage = async (image: string, method: "free" | "ai") => {
    requestRef.current?.controller.abort();
    const controller = new AbortController();
    const id = ++sequenceRef.current;
    requestRef.current = { id, controller };
    setReading(true);
    setError("");
    setProgress(method === "free" ? "Preparing the free reader…" : "Reading with AI…");
    try {
      if (method === "free") {
        const result = await readFlyerLocally(image, controller.signal, (message) => {
          if (requestRef.current?.id === id) setProgress(message);
        });
        if (controller.signal.aborted || requestRef.current?.id !== id) return;
        setReadText(result.text);
        setDraft(result.draft);
        setWarnings(result.warnings);
      } else {
        const response = await requestPhotoFunction("event-photo-import", {
          image, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }, controller.signal);
        const extracted = await readEventImportResponse(response);
        if (controller.signal.aborted || requestRef.current?.id !== id) return;
        setDraft(toEventDraft(extracted));
        setWarnings(extracted.warnings);
      }
      setReviewOpen(true);
    } catch (cause) {
      if (controller.signal.aborted || requestRef.current?.id !== id) return;
      setError(`${cause instanceof Error ? cause.message : "Couldn't read that flyer."} You can still enter the event manually below.`);
      setReviewOpen(true);
    } finally {
      if (requestRef.current?.id === id) setReading(false);
    }
  };

  const readPhoto = async (file: File) => {
    if (!user) {
      toast.error("Sign in to import an event photo.");
      return;
    }
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image. On iPhone, a screenshot of a PDF works too.");
      return;
    }
    if (file.size > 12_000_000) {
      setError("That image is over 12 MB. Take a screenshot or choose a smaller photo.");
      return;
    }

    requestRef.current?.controller.abort();
    const controller = new AbortController();
    const id = ++sequenceRef.current;
    requestRef.current = { id, controller };
    setReading(true);
    setReviewOpen(false);
    setCreated(null);
    setError("");
    setWarnings([]);
    setDraft(emptyEventDraft());
    setReadText("");
    setProgress("Preparing photo…");

    try {
      const image = await shrinkPhoto(file);
      if (controller.signal.aborted) return;
      setPhoto(image);
      await readImage(image, "free");
    } catch (cause) {
      if (controller.signal.aborted || requestRef.current?.id !== id) return;
      const message = cause instanceof Error ? cause.message : "Couldn't read that flyer.";
      setError(`${message} You can still enter the event manually below.`);
      setReviewOpen(true);
    } finally {
      if (requestRef.current?.id === id) setReading(false);
    }
  };

  const reset = () => {
    requestRef.current?.controller.abort();
    requestRef.current = null;
    setPhoto("");
    setReadText("");
    setDraft(emptyEventDraft());
    setWarnings([]);
    setReviewOpen(false);
    setCreated(null);
    setReading(false);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const createEvent = async () => {
    const problems = validateEventDraft(draft);
    if (problems.length) {
      toast.error(problems[0]);
      return;
    }
    if (!user) {
      toast.error("Sign in to create the event.");
      return;
    }

    setSaving(true);
    const eventId = crypto.randomUUID();
    try {
      const { start, end } = eventTimestamps(draft);
      const { error: ownershipError } = await supabase.from("content_ownership").insert({
        content_id: eventId,
        content_type: "event",
        owner_id: user.id,
      });
      if (ownershipError) throw new Error(ownershipError.message);

      const { error: eventError } = await supabase.from("events").insert({
        id: eventId,
        name: draft.name.trim(),
        description: eventDescription(draft),
        type: draft.eventType,
        start_date: start.toISOString(),
        end_date: end?.toISOString() ?? null,
        location: draft.location.trim() || null,
        capacity: draft.capacity ? Number(draft.capacity) : null,
        tags: [draft.eventType, "flyer-import", ...(draft.allDay ? ["all-day"] : [])],
        created_by: user.id,
        slots: [],
        requested_items: [],
        featured_artists: [],
        gallery_items: [],
      });
      if (eventError) {
        await supabase.from("content_ownership").delete().match({ content_id: eventId, content_type: "event" });
        throw new Error(eventError.message);
      }
      setCreated({ id: eventId, draft: { ...draft } });
      toast.success("Event created. Add it to your calendar below.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Couldn't create the event. Your details are still here.");
    } finally {
      setSaving(false);
    }
  };

  const disabled = !user || reading || saving;

  return (
    <Layout>
      <div className="container mx-auto max-w-5xl px-4 py-8 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" asChild className="-ml-3">
            <Link to="/events/upcoming"><ArrowLeft className="mr-2 h-4 w-4" />Events</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/events/create">Enter a full event manually</Link>
          </Button>
        </div>

        <div className="mt-5 max-w-2xl">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
            <ScanLine className="h-4 w-4" />Photo to event
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Turn a flyer into an event</h1>
          <p className="mt-3 text-muted-foreground">
            Upload a poster, listing, or screenshot. Check what it found, then create the event and add it to your phone calendar.
          </p>
        </div>

        {!authLoading && !user && (
          <Alert className="mt-6">
            <CircleAlert className="h-4 w-4" />
            <AlertTitle>Sign in to import a flyer</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center gap-3">
              Your photo is used to read the flyer and isn’t saved to your event.
              <Button size="sm" asChild><Link to="/login">Sign in</Link></Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">1. Add the listing photo</CardTitle>
              <CardDescription>A clear, straight-on photo or screenshot works best.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void readPhoto(file);
                }}
              />
              {photo ? (
                <div className="overflow-hidden rounded-lg border bg-muted">
                  <img src={photo} alt="Event listing being imported" className="max-h-[32rem] w-full object-contain" />
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="flex h-auto min-h-56 w-full flex-col items-center justify-center whitespace-normal rounded-lg border-dashed bg-muted/30 p-6 text-center"
                  onClick={() => fileRef.current?.click()}
                  disabled={disabled || authLoading}
                >
                  <ImagePlus className="mb-3 h-8 w-8 text-muted-foreground" />
                  <span className="font-medium">Choose a flyer or screenshot</span>
                  <span className="mt-1 text-sm text-muted-foreground">JPEG, PNG, or WebP · up to 12 MB</span>
                </Button>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant={photo ? "outline" : "default"} onClick={() => fileRef.current?.click()} disabled={disabled || authLoading}>
                  <ImagePlus className="mr-2 h-4 w-4" />{photo ? "Choose another photo" : "Choose photo"}
                </Button>
                {(photo || reviewOpen) && <Button variant="ghost" onClick={reset} disabled={saving}><RotateCcw className="mr-2 h-4 w-4" />Start over</Button>}
                {photo && !created && !reading && <Button variant="outline" onClick={() => void readImage(photo, "free")} disabled={disabled}><ScanLine className="mr-2 h-4 w-4" />Read again · free</Button>}
                {reading && <Button variant="outline" onClick={() => { requestRef.current?.controller.abort(); setReading(false); setReviewOpen(true); }}><Square className="mr-2 h-4 w-4" />Stop</Button>}
              </div>
              {reading && (
                <div className="flex items-center gap-3 rounded-md border bg-muted/40 p-3 text-sm" role="status">
                  <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-primary" />
                  {progress}
                </div>
              )}
              {error && <Alert variant="destructive"><CircleAlert className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>}
              <p className="text-xs text-muted-foreground">Free text reading · on this device · no AI credits. The photo is not saved to your event.</p>
              {photo && !created && <Button variant="outline" className="h-auto min-h-10 w-full whitespace-normal" onClick={() => void readImage(photo, "ai")} disabled={disabled}><Sparkles className="mr-2 h-4 w-4 shrink-0" />Read with AI · uses workspace credits</Button>}
              {readText && <details className="rounded-md border p-3">
                <summary className="cursor-pointer text-sm font-medium">Text from photo</summary>
                <Label className="sr-only" htmlFor="import-read-text">Text from photo</Label>
                <Textarea id="import-read-text" className="mt-3" rows={8} value={readText} onChange={(event) => setReadText(event.target.value)} disabled={reading || saving || !!created} />
                <Button variant="outline" className="mt-2" disabled={disabled || !!created} onClick={() => { const result = eventDraftFromText(readText); setDraft(result.draft); setWarnings(result.warnings); }}><ScanLine className="mr-2 h-4 w-4" />Fill from corrected text</Button>
              </details>}
            </CardContent>
          </Card>

          <Card className={!reviewOpen ? "opacity-70" : ""}>
            <CardHeader>
              <CardTitle className="text-lg">2. Review the event</CardTitle>
              <CardDescription>Correct anything that looks wrong before saving.</CardDescription>
            </CardHeader>
            <CardContent>
              {!reviewOpen ? (
                <div className="flex min-h-56 items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {reading ? "The editable details will appear here." : "Choose a photo to fill in these details."}
                </div>
              ) : (
                <fieldset className="min-w-0 space-y-4" disabled={reading || saving || !!created}>
                  {warnings.length > 0 && (
                    <Alert>
                      <CircleAlert className="h-4 w-4" />
                      <AlertTitle>Check these details</AlertTitle>
                      <AlertDescription><ul className="list-disc space-y-1 pl-4">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></AlertDescription>
                    </Alert>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="import-name">Event name *</Label>
                    <Input id="import-name" value={draft.name} onChange={(event) => update("name", event.target.value)} disabled={saving} placeholder="Event name" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="import-type">Event type</Label>
                      <Select value={draft.eventType} onValueChange={(value) => update("eventType", value as EventDraft["eventType"])} disabled={saving}>
                        <SelectTrigger id="import-type"><SelectValue /></SelectTrigger>
                        <SelectContent>{EVENT_TYPES.map((type) => <SelectItem key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="import-capacity">Capacity</Label>
                      <Input id="import-capacity" type="number" min="1" step="1" inputMode="numeric" value={draft.capacity} onChange={(event) => update("capacity", event.target.value)} disabled={saving} placeholder="If listed" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-md border p-3">
                    <Label htmlFor="import-all-day" className="cursor-pointer">All-day event</Label>
                    <Switch
                      id="import-all-day"
                      checked={draft.allDay}
                      onCheckedChange={(checked) => setDraft((current) => ({ ...current, allDay: checked, startTime: checked ? "" : current.startTime, endTime: checked ? "" : current.endTime }))}
                      disabled={saving}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="import-start-date">Start date *</Label>
                      <Input id="import-start-date" type="date" value={draft.startDate} onChange={(event) => update("startDate", event.target.value)} disabled={saving} />
                    </div>
                    {!draft.allDay && <div className="space-y-2">
                      <Label htmlFor="import-start-time">Start time *</Label>
                      <Input id="import-start-time" type="time" value={draft.startTime} onChange={(event) => update("startTime", event.target.value)} disabled={saving} />
                    </div>}
                    <div className="space-y-2">
                      <Label htmlFor="import-end-date">End date</Label>
                      <Input id="import-end-date" type="date" value={draft.endDate} onChange={(event) => update("endDate", event.target.value)} disabled={saving} />
                    </div>
                    {!draft.allDay && <div className="space-y-2">
                      <Label htmlFor="import-end-time">End time</Label>
                      <Input id="import-end-time" type="time" value={draft.endTime} onChange={(event) => update("endTime", event.target.value)} disabled={saving} />
                    </div>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Times use this device’s timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}.
                    {!draft.allDay && " An end time without an end date uses the start date."}
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="import-location">Venue, address, or online link</Label>
                    <Input id="import-location" value={draft.location} onChange={(event) => update("location", event.target.value)} disabled={saving} placeholder="Where is it?" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="import-description">Description</Label>
                    <Textarea id="import-description" rows={5} value={draft.description} onChange={(event) => update("description", event.target.value)} disabled={saving} placeholder="Lineup, age restriction, what to bring, and other printed details" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="import-price">Price</Label>
                      <Input id="import-price" value={draft.price} onChange={(event) => update("price", event.target.value)} disabled={saving} placeholder="Free, $10, $15–$20…" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="import-ticket-url">Ticket or info link</Label>
                      <Input id="import-ticket-url" type="url" value={draft.ticketUrl} onChange={(event) => update("ticketUrl", event.target.value)} disabled={saving} placeholder="https://…" />
                    </div>
                  </div>
                  <Button className="w-full" size="lg" onClick={createEvent} disabled={disabled || !!created}>
                    {saving ? <LoaderCircle className="mr-2 h-5 w-5 animate-spin" /> : <CalendarPlus className="mr-2 h-5 w-5" />}
                    {saving ? "Creating event…" : created ? "Event created" : "Create event"}
                  </Button>
                </fieldset>
              )}
            </CardContent>
          </Card>
        </div>

        {created && (
          <Card className="mt-6 border-primary/40">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary"><CheckCircle2 className="h-5 w-5" /><CardTitle className="text-lg">3. Add it to your calendar</CardTitle></div>
              <CardDescription>{created.draft.name} is now an event in Garflock.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button size="lg" onClick={() => {
                downloadEventCalendar(created.draft, created.id, window.location.origin);
                toast.success("Calendar file downloaded. Open it to add the event.");
              }}>
                <Download className="mr-2 h-5 w-5" />Add to phone calendar
              </Button>
              <Button size="lg" variant="outline" asChild><Link to={`/events/${created.id}`}>View event<ExternalLink className="ml-2 h-4 w-4" /></Link></Button>
              <Button size="lg" variant="ghost" onClick={reset}>Import another</Button>
              <p className="w-full text-xs text-muted-foreground">Open the downloaded .ics file with Apple Calendar, Google Calendar, or Outlook to confirm adding it.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
