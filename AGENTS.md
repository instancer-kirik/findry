# Architecture rules
- Keep tentative meeting availability separate from scheduled meetings; link-scoped RPCs expose names and times without exposing respondent edit keys, while only authenticated organizers can finalize a poll.

- Keep inventory edits as row-local drafts with explicit saves to `space_tools`; this prevents incomplete cell edits from being persisted.
- Store cutting-part maintenance as a validated `params.cutting_maintenance` object, and keep inferred inspection suggestions separate from saved condition; this preserves inventory permissions and avoids claiming unobserved wear.
- Share a place-scoped inventory state between floorplan assignment and zone contents, checking inventory admin rights independently of plan ownership; this keeps successful assignments synchronized without broadening permissions.
- Parse DXF drawings with dxf-parser and store normalized line segments in a single floorplan item's metadata (or a bundled drawing key for seeded reference drawings); this preserves editable placement and existing floorplan access rules without creating hundreds of wall items.
- Import drawings at explicit physical units without auto-fitting room dimensions; this prevents distortion of measured floorplans.
- Run inventory photo recognition in the admin-or-manager (moderator role) checked `catalog-detect` edge function and save only user-reviewed rows to `space_tools`; this keeps the AI key server-side and prevents unreviewed guesses from entering inventory.
- Keep camera recognition sequential and pause on failures; suppress exact repeated identities per explicit batch and release camera tracks on close/unmount so bulk capture cannot overlap requests or silently inflate quantities.
- Stream recognition progress and the final reviewed candidate list across the browser boundary; this avoids buffering slow recognition and keeps interrupted replies from being mistaken for successful empty scans.
- Reuse Fumbler's shared `artists`/`artist_media`/`user_artist_relationships` tables and private `artist-media` bucket for Follow suggestions (same backend); only artists with preview media are suggested, and uploads are shown through temporary signed links.
- Read flyer text with lazy-loaded browser OCR and locally served worker/core/language assets by default; AI recognition is an explicit authenticated option, so free reading never spends workspace credits.
- Parse OCR dates conservatively with chrono-node, preserve the original text and flag missing years/ambiguous dates; only save reviewed fields and generate the calendar from the same draft.
- Send photo-recognition streams through the shared authenticated request helper using the Supabase client's configuration; optional environment variables must not send requests to the app's HTML page.
