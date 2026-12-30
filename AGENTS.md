# AGENTS.md

## Current state
- Landing page lives in `src/pages/Landing.tsx` (`/`). `src/App.tsx` defines React Router routes: real auth pages `/login`, `/register`, `/verify-otp` (`src/pages/Login.tsx`, `Register.tsx`, `VerifyOtp.tsx` using shared primitives in `src/components/form.tsx`); placeholders `/forgot-password`, `/reset-password`; protected `/app` (ProtectedRoute → AppShell → placeholder Dashboard); and 404. Forgot/reset pages, dashboard, meeting UI, WebSocket, and backend-backed UI are **not built yet**. `README.md` is still the generic Vite README (its type-aware ESLint example is **not** applied).
- Auth/API plumbing exists: `src/lib/api.ts` (fetch wrapper, localStorage `tokenStore` under `lexicon.accessToken`, single-flight 401 refresh, `ApiError`), `src/context/AuthContext.tsx` (`AuthProvider` / `useAuth`), `src/components/AppShell.tsx`, `src/components/ProtectedRoute.tsx`. Base URL is `VITE_API_URL` (default `http://localhost:4000`; see `.env.example`; `.env` is gitignored).
- Auth forms verify against the real backend endpoints (`POST /auth/register`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/login`). In dev the backend logs OTPs to its console. Use `http://localhost:5173` (not `127.0.0.1`) when testing so backend CORS accepts the origin.
- The product (from the companion backend) is **live meeting transcription + translation** (meetings, segments, action items, summaries), not a simple paste-text translator box.
- Single npm package (`package-lock.json`, ESM). Entry: `index.html` → `src/main.tsx` → `src/App.tsx`. Existing scaffold is React 19 + Vite 8 + TypeScript 6 (not React 18); runtime deps are `react`, `react-dom`, `react-router-dom`, `tailwindcss`, `@tailwindcss/vite`, and `@fontsource/*`. **No HTTP client library, state library, test runner, or icon/UI library is installed.**

## Commands & verification
- Use npm and Node `^20.19.0 || >=22.12.0` (Vite 8 engine requirement): `npm ci`.
- Dev server: `npm run dev` (Vite default `http://localhost:5173`).
- Verify with `npm run lint` and `npm run build` (`tsc -b && vite build`). For typecheck-only, run `npx tsc -b`.
- **No `test` or `typecheck` script exists** and no test framework is configured; don't claim `npm test` passes. Root `tsconfig.json` is solution-style (`"files": []` + references), so bare `npx tsc --noEmit` / `tsc -p .` checks nothing.
- ESLint (`npm run lint`) is **not type-aware** (`tseslint.configs.recommended`); lint passing does not mean types pass. `eslint.config.js` targets only `**/*.{ts,tsx}` and ignores `dist`.

## Codebase conventions & toolchain gotchas
- TypeScript project references: `tsconfig.app.json` covers `src`; `tsconfig.node.json` covers only `vite.config.ts`. Enforced flags include `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` (use `import type` for type-only imports), and `erasableSyntaxOnly` (**no `enum` or constructor parameter properties**). `allowImportingTsExtensions` is on (`./App.tsx` in `main.tsx`).
- Styling is **Tailwind CSS v4** (`@tailwindcss/vite` plugin; `@import "tailwindcss"` in `src/index.css`). Design tokens live in `@theme` there: `bg-bg`, `bg-surface`, `bg-card`, `bg-card-hover`, `text-text`, `text-muted`, `text-accent`, `text-accent-2`, `bg-accent-dim`, plus `font-display` (Cormorant Garamond) and `font-body` (Manrope). Fonts are self-hosted via `@fontsource/*` imports — **never add Google Fonts/CDN links**.
- Non-negotiable design rules: `border-radius: 0 !important` globally (never use `rounded-*`); **no borders on cards/sections/panels** (separate surfaces with backgrounds, use background gradients for rules, no `border-*` classes on cards/sections/panels); **no emojis anywhere**; headings use `font-display tracking-[-0.02em]`; eyebrows/nav labels use uppercase `text-[0.7rem] tracking-[0.16em]`; transitions use `duration-200 ease-[cubic-bezier(0.25,0.1,0.25,1)]`. Keep plain CSS out of components (Tailwind v4 only). Responsive breakpoint is `max-[900px]:`.
- `src/main.tsx` renders `<StrictMode>`; React Compiler is off, so effects double-invoke in dev. WebSocket, `MediaRecorder`, and timer effects must clean up in their cleanup function.

## Companion backend (`../translator_backend`)
A separate Express 5 + Prisma/PostgreSQL + `ws` repo is checked out next to this one at `../translator_backend` (verify it exists; not part of this git repo).
- **Source of truth**: read `../translator_backend/src/app.ts`, `src/routes/`, `src/controllers/*Schemas.ts`, `src/ws/stream.ts`, `src/ws/sessionManager.ts`, `src/services/meetingService.ts`, and `src/services/transcriptionAdapter.ts` rather than guessing payloads.
- Its `AGENTS.md` is partly stale: `POST /meetings/:id/finalize` **does** synchronously generate a local NLP summary and return `status: 'completed'` (`summary` can still be `null` if generation throws), and `createTranscriber` uses Groq for **any non-empty** `GROQ_API_KEY` (only `NODE_ENV=test` or an unset key selects `PassthroughTranscriber`).

### Local wiring
- Backend `npm run dev` listens on `PORT` (default `4000`) with **no `/api` prefix**: HTTP `/auth`, `/meetings`, `/search`, `/export`, `/health`; WebSocket `/ws`.
- Default backend CORS allows only `http://localhost:5173` (`CORS_ORIGINS`) with `credentials: true`. `vite.config.ts` has **no proxy**; either keep Vite on 5173 and call `http://localhost:4000` (e.g. via `VITE_API_URL` in gitignored `.env.local`) or configure both proxy/CORS together.

### Auth & HTTP gotchas
- Protected HTTP routes require `Authorization: Bearer <accessToken>`. The refresh token is an **HttpOnly cookie** (`refreshToken`, `path=/auth/refresh`, `sameSite=strict`) rotated on each `POST /auth/refresh`. Use `credentials: 'include'` on backend fetches so cookies are stored/sent.
- `POST /auth/login` returns `{ accessToken, user }`; `POST /auth/refresh` returns only `{ accessToken }`.
- **Single-flight refresh requests**: concurrent or replayed `/auth/refresh` calls are treated as token reuse and **revoke the entire token family** (logging the user out). Combine with a StrictMode-safe guard if refreshing on app mount.
- Zod bodies use `.strict()` (extra fields such as `confirmPassword` cause `400 validation_error`). Error responses use `{ error: <code>, details?: ... }`, not `{ message }`. Login is rate-limited to **5 attempts / 15 min per IP+email** — never auto-retry failed logins.
- Registration flow is `POST /auth/register` → `POST /auth/verify-otp` (`{ email, code }`, 6 digits) → `POST /auth/login` (unverified login returns `403 email_not_verified`). Outside `NODE_ENV=production`, the backend **logs OTPs and reset links to its console instead of emailing**.
- Password reset emails/links point to `<first CORS origin>/reset-password?token=<token>` — the frontend must serve that route and POST `{ token, password }` (`password` 8–128 chars) to `/auth/reset-password`.

### Meetings & WebSocket gotchas
- Create body: `{ title, sourceLang, targetLang }` (2–3 lowercase letter codes). `GET /meetings` returns `{ items, total, limit, offset }` (no segments); `GET /meetings/:id` returns `{ meeting }` including `segments`, `summary`, `actionItems`.
- WS URL: `ws://localhost:4000/ws?token=<accessToken>&meetingId=<id>` (browsers can't set an Authorization header on WebSocket). Close codes: `4401` missing/invalid token, `4404` unknown/unowned meeting — refresh the token on `4401` rather than reconnecting in a tight loop.
- **Two transcription modes change what the client must send**:
  - Without `GROQ_API_KEY` (`PassthroughTranscriber`), **binary audio frames are ignored**. Send JSON `{type:'partial', text}` (echoed back **untranslated**) or `{type:'final', seq, startMs, endMs, text, speaker?}` with strictly increasing `seq` (`seq <= lastSeq` is dropped).
  - With non-empty `GROQ_API_KEY` (`GroqWhisperTranscriber`), send binary `webm/opus` audio; server batches (~3s or ≥16 KB), **emits no partials**, assigns `seq` itself, and returns `final` frames. See `transcriptionAdapter.ts`.
- WS `final` frames emit `segment` with only `{seq, startMs, endMs, speaker, originalText, translatedText}` — **no `id`**. Editing a segment (`PATCH /meetings/:id/segments/:segmentId`) needs the segment UUID, so refetch `GET /meetings/:id` to map `seq` → `id`.
- `translatedText` is `null` when translation fails. Outside `NODE_ENV=test`, translation calls `TRANSLATOR_URL` (default `http://localhost:5000`, LibreTranslate-style `/translate`); if that service isn't running, segments save with `translatedText: null` (mock `[target]` text is test-only). Display fallback: `editedText ?? translatedText ?? originalText`.
- Export `GET /export/:id?format=markdown|json|srt` returns `409` while `recording` and requires a Bearer header, so download via `fetch` → `Blob` (a plain `<a href>` or `window.open` will get `401`).
