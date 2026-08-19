# Nexora AI — AI Career & Interview Assistant (Frontend)

React + Vite frontend for the Spring Boot AI backend. Talks only to `/api/v1/...` — no backend logic was changed or reinvented.

## Run it

```bash
npm install
cp .env.example .env   # set VITE_API_BASE_URL to your Spring Boot host
npm run dev
```

Production build: `npm run build` → outputs to `dist/`.

## Architecture

```
src/
 ├── api/            One module per backend feature (roadmapApi.js, interviewApi.js, ...),
 │                    all funneled through httpClient.js for consistent error handling.
 │                    dispatch.js maps a feature key -> its API function so pages stay generic.
 ├── components/
 │    ├── layout/     Sidebar, Topbar, AppShell (collapsible desktop sidebar, mobile drawer)
 │    ├── chat/       MessageBubble, PromptComposer, ConversationRail (conversation switcher)
 │    ├── features/   StructuredResult + resultConfigs.js — turns each DTO into scannable
 │    │                sections instead of raw JSON. SmartValue renders string/array/object
 │    │                fields generically, so it degrades gracefully if the DTO shape shifts.
 │    └── ui/          Design-system primitives: Button, Card, Badge, Toast, EmptyState, etc.
 ├── context/
 │    └── ConversationContext.jsx   Owns conversationId generation + localStorage persistence.
 ├── pages/            Dashboard, FeaturePage (generic — drives roadmap/interview/projects/
 │                      codingReview/apiReview/linkedin), ResumePage (dedicated upload UI).
 └── utils/features.js Single source of truth for feature metadata (route, icon, prompt mode).
```

`FeaturePage` is generic across six of the seven AI features — it reads a `featureKey`, looks up
the right API function via `dispatch.js`, and renders results via `resultConfigs.js`. Only the
resume upload flow (`ResumePage`) needed bespoke UI, since it's a file upload rather than a prompt.

## Conversation ID handling

- A `conversationId` (UUID v4) is generated on the frontend the moment a conversation starts —
  either via "New chat" or on the first message if no conversation is active yet.
- It's stored per-conversation in `localStorage` (`ConversationContext`) and reused for every
  subsequent request in that thread, so the backend's ChatMemory keeps context.
- Opening a past conversation (from the sidebar or Dashboard) reuses its existing id; it is never
  regenerated.

## Two things worth flagging in the existing API contract

Per your instructions, these are called out rather than silently worked around:

1. **Large text via GET query params.** `roadmap-assistant`, `interview-assistant`,
   `project-suggest`, and `profile-summary` take `userPrompt` as a query parameter on a `GET`.
   That's fine for short prompts, but interview prep or roadmap inputs can realistically run to
   several paragraphs — long enough to hit typical server/proxy URL-length limits (many default
   to ~8KB, some infra caps far lower). The frontend currently sends whatever the user types as-is
   via `URLSearchParams`, so very long prompts could fail at the infra layer before your backend
   even sees them. If that turns out to be a real constraint, moving these to `POST` with a JSON
   body (like `coding-review` and `api-review` already do) would remove the ceiling.
2. **`coding-review` / `api-review` request body shape is ambiguous.** The spec says "Request
   body: `userPrompt`" without a wrapping shape. I implemented it as `POST` with JSON body
   `{ "userPrompt": "..." }` (matching Spring's usual `@RequestBody` DTO pattern with a single
   field). If your backend instead expects a raw text body or a differently-named field, that's a
   one-line change in `src/api/codingReviewApi.js` / `apiReviewApi.js`.

## Resume upload

`resumeApi.js` sends the file as multipart under the field name `"file"` (Spring's conventional
`@RequestParam("file") MultipartFile` binding). If your controller binds a different parameter
name, update that one line.

## Environment variables

Only `VITE_API_BASE_URL` is used. No secrets (Gemini key etc.) ever touch the frontend — all AI
calls go through your Spring Boot backend.

- **Dev (`npm run dev`):** leave it blank. Requests go to the same origin
  (`http://localhost:5173/api/v1/...`) and Vite's dev proxy (`vite.config.js` → `server.proxy`)
  forwards them to `http://localhost:8080`. This sidesteps CORS entirely in development without
  touching the backend.
- **Production build:** set it to your real backend origin. There's no dev proxy in a static
  build, so the backend must send CORS headers allowing the frontend's origin.

## Verifying requests actually hit the backend

Every request and response is logged to the browser console in dev mode (`import.meta.env.DEV`),
collapsed by default — expand a group to see method, URL, payload/form-data, status, and response
body. This is implemented in `src/api/apiLogger.js` and wired into every call in
`src/api/httpClient.js`, including the XHR-based multipart upload. Network failures (backend down,
CORS blocked) are logged and surfaced distinctly from HTTP error responses (4xx/5xx) — the two are
never conflated, and neither is ever hidden behind the loading state.

You can also just open the Network tab: with the dev proxy running, submitting any feature sends a
request to `/api/v1/conversation/{id}/...`, visible as a proxied call to `localhost:8080` in Vite's
terminal output.
