# DXF floorplan import
 
# Rapid camera cataloging
- [x] Handle interrupted/HTML recognition replies and stream pending scans without losing batch candidates; seven regression tests pass, direct gateway recognition works, and deployed function returns JSON for signed-out requests.
- [x] Keep a real desktop/mobile camera preview open with sequential automatic recognition and repeat suppression.
- [x] Keep batch review and explicit inventory saves; stop automatic scanning on recognition errors.
- [x] Verify camera capture, pause, repeat handling, and compact layout with a fake webcam and simulated authorized recognition; three batch tests pass.
- [ ] Verify real authenticated recognition and inventory save — blocked by external Supabase without a managed session.
 
# Meeting availability
# Cutting-part maintenance
- [x] Add inline sharpening/replacement status, part specs, notes and replacement links with maintenance filtering.
- [x] Identify 21 existing cutting-tool/consumable inspection candidates without inventing condition or compatibility.
- [x] Test maintenance rules and public inventory display.
- [ ] Verify signed-in maintenance saves — blocked by external Supabase without a managed test session.

- [x] Add shareable meeting polls, respondent availability selection, overlap results and organizer time confirmation.
- [x] Verify availability calculations and guest response saving, reload, editing and overlap readback with a temporary poll; remove test data.
- [ ] Verify signed-in poll creation and organizer time confirmation — blocked by external Supabase without a managed test session.

- [x] Add DXF import with units, preview and placement without resizing rooms.
- [x] Add the uploaded workshop drawing as a locked reference on the hackerspace plan.
- [x] Verify drawing dimensions, parser validation, saved outline rendering and selection.
- [ ] Verify signed-in file import and save — blocked by external Supabase without a managed test session.

# Faster zone assignment
- [x] Add side inventory location filtering and distinguish building floors from rack tiers in selected details.
- [x] Add a searchable inventory side panel with touch and mouse drag-to-zone assignment.
- [x] Add searchable assignment in zone details and keep contents synchronized.
- [x] Add a floating hide/show details control.
- [x] Verify public inventory search and compact/desktop hide/show controls without runtime errors.
- [ ] Verify authenticated drag assignment and saved location readback — blocked by external Supabase without a managed test session.
# Photo event import
- [x] Make free on-device OCR the default, preserve review and calendar export, and correct the request address for both flyer and inventory readers.
- [x] Verify real OCR from a fresh photo with no AI calls, date parsing, mobile controls, simulated save/calendar agreement, and both readers' streamed responses; 17 tests pass.
- [x] Add authenticated flyer-photo extraction with an editable review before saving.
- [x] Create the event and provide an Apple/Google/Outlook-compatible calendar download.
- [x] Test calendar generation, response handling, signed-out UI, and Create Hub navigation; eight tests pass.
- [ ] Verify real signed-in recognition and event save — blocked by external Supabase without a managed test session.
