# Momentiq

Birthday experiences made personal and shareable.

## First-time setup

1. Install Node.js 20.9 or newer and run `npm install` in this repository.
2. Create a Supabase project. You do not need to create a table or bucket in the dashboard.
3. Run `powershell -ExecutionPolicy Bypass -File .\scripts\setup-supabase.ps1` from the repository root. The script reads the project URL from `.env`, signs in to the Supabase CLI if needed, links the project, and applies the migration, creating the table and bucket. For a non-interactive run, add a Supabase personal access token as `SUPABASE_ACCESS_TOKEN` in `.env` (this is separate from the project's secret API key).
4. In the Supabase dashboard, copy the project URL and create a server-side secret API key. Put both in `.env.local` using `.env.example` as the template. Never expose `SUPABASE_SECRET_KEY` with a `NEXT_PUBLIC_` prefix.
5. Start the app with `npm run dev`.

The migration creates the single `experiences` table, its indexes and constraints, enables RLS without public policies, and creates a private `momentiq-files` Storage bucket. It supports five MVP types, including Roast & Toast. The share identifier is `slug`, used at `/b/[code]`.

After the initial setup, rerun the same script when new files are added under `supabase/migrations/`. The current follow-up migration adds atomic Roast & Toast contribution and room-close functions; it does not add another application table.

## Storage model

Draft creation stays in browser memory. When a creator generates the share link, the app writes the experience row and returns `/b/{slug}` only after the save succeeds. Roast & Toast saves its room when the creator creates its invitation link so contributors can submit. The database unique constraint on `slug` is the final authority for availability; a debounced Bloom-filter check may be added as a lookup optimization, but cannot replace that constraint.

Uploads go to private Storage and `file_paths` records their object paths. Shared pages should use server routes to retrieve only intended shareable output; do not return private input or access-token hashes.

## Non-AI backend endpoints

- `GET /api/codes/check?code=...` checks the indexed slug before publish. The database unique constraint remains the final race-safe check.
- `POST /api/experiences` publishes the browser draft, validates metadata and photos, stores files privately, and returns `/b/{code}` plus a one-time creator token.
- `GET /api/experiences/{code}` returns public output and short-lived signed photo URLs. It omits raw input and hides Future Me output until `input_data.unlockAt`.
- `PATCH /api/experiences/{code}` uses `Authorization: Bearer <creator-token>` to update output or close a Roast & Toast room.
- `DELETE /api/experiences/{code}` uses the creator token to delete the experience and its files.
- `POST /api/experiences/{code}/contributions` accepts bounded Roast & Toast submissions and appends them atomically through a database function.
- `POST /api/experiences/{code}/answer` checks a Memory Escape answer without returning the accepted answers in the public experience response.

The creator token is returned only when publishing and its SHA-256 hash is stored in `access_token_hash`. Save the token in the creator's browser when the frontend is implemented; it is required for edits and deletion. Shared experience reads and Roast & Toast contributions remain public by design.

## Gemini API

Add `GEMINI_API_KEY` to `.env` for local development and to the deployment's server environment. Keep it server-side. The app is locked to `gemini-4-hydrogen`; the model cannot be changed through environment variables, preventing accidental routing to a paid model. The AI route is `POST /api/ai/generate`; send JSON `{ "type": "birthday-times", "details": { ... } }`, or multipart data with a JSON `payload` field and image files under `images`. It accepts JPEG, PNG, and WebP images, up to 4 files and 3 MB total.

The prompt combines a short system instruction, a feature task, and user details; the entire text is capped at 300 words. Prompt injection is treated as untrusted input, and the model has no tools or database access. Output is schema-validated plain-text content returned as typed fields for UI components. Gemini 4 Hydrogen accepts multimodal input but returns text only; use frontend design and user-uploaded images for visual richness rather than paid image-generation calls. Gemini's Interactions API request uses `store: false`.
