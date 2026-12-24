# CrocNotes: live collaboration and Canva-style features

## Intent

Workshops where several people edit one document at the same time. Borrow Canva's feature behaviour only; the home page and the black and white look stay. No Canva assets, templates or art.

## Approaches

1. **Yjs over Supabase Realtime broadcast (chosen).** No server code, no database change, no deploy change. Yjs makes concurrent typing converge.
2. Cloudflare Durable Object room in the Worker. Needs a new binding and deploy; more code.
3. Own merge of broadcast operations. No dependency, but concurrent typing can diverge.

## Design

- The room is the document id. The link is `#live=<id>`; anyone with the link can edit, with no sign-in.
- Only the person who presses Share seeds the room. Each browser keeps the room's Yjs state, so a reload or offline edits merge and nothing is duplicated.
- Shared: text, title, look, page count, strokes, boxes, items, comments. Not shared: folder and handwriting sets, so each person sees their own handwriting.
- Presence: names and cursors on the paper. Undo and redo only revert your own changes.
- Without Supabase settings the room works between tabs of one browser (development).
- Remote data is checked by `toDoc`, the same as stored data.

## Next batch: features Canva has and CrocNotes lacks

Timer, zoom, ruler and grid already existed (checked 2026-12-24); page notes added. View-only link not built: a room without a server check cannot enforce it. Forms, mockups, video, audio tracks and 3D are left out until asked.

## Limits

- Messages are cut into parts under Realtime's size limit.
- A new person sees nothing until somebody who has the room is online.
