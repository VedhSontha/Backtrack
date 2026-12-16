# Backtrack: find the gap behind the gap

Backtrack turns a student's own notes into a 3D map of how the ideas connect. It then finds the **missing foundation** behind the topic they're stuck on and walks them back up through a short lesson, explaining it back, spotting mistakes, and spaced quick checks.

Built for Ryze Hacks 2026 (AI in Education track).

## What it does

| Feature | What happens |
|---|---|
| **3D concept map** | Upload a PDF or paste notes; Gemini extracts concepts and prerequisites; shown as a 3D graph with foundations at the bottom, coloured by mastery. |
| **Root Cause** | Adaptive diagnosis. Multiple-choice questions whose wrong options each map to a named misconception, plus a "how sure are you?" tap. It digs below a concept only when the answer shows a real gap. Result: the root cause, what fixing it unlocks, and a path back. |
| **Lesson** | A short lesson from the student's own notes (with page citations), a worked example and 3 checks. |
| **Teach-Back** | Explain the concept to an AI "classmate" (typed or spoken via the Web Speech API) and get a report: what was right, what was skipped, what was wrong. |
| **Find the Flaw** | A worked solution with 1–2 planted mistakes based on the student's own misconceptions. Answer keys stay on the server. |
| **Mistake X-ray** | Photograph wrong working; Backtrack transcribes it, finds the first broken line, names the belief behind it and links to the concept underneath. |
| **Quick checks** | Spaced retention checks 1, 3, 7 and 14 days after mastering a concept. A miss drops it back to amber. |
| **Memory** | Remembers each student's recurring mix-ups and aims later questions at them. Students can see and delete everything. |
| **Planner** | Subjects, topics with done/not-done, exam and quiz dates on a calendar, to-dos. |
| **Pilot mode** | An honest before/after study: anonymous participants (P1, P2…) join with a code, consent, take quiz A, use Backtrack, take a matched quiz B and rate the diagnosis. Quizzes are marked automatically; every run is reported. |

## Run it locally

1. `npm install`
2. Create a free Supabase project. In **Authentication → Sign In / Providers**, turn on **Anonymous sign-ins** and turn off **Confirm email**.
3. Copy `.env.example` to `.env.local` and fill it in (Supabase URL, anon key, service role key, session-pooler DB URL; a free Gemini key from https://aistudio.google.com). **Never commit `.env.local`.**
4. Create the database (tables, row-level security, private storage bucket), then run the security checks:
   ```
   node scripts/db-apply.mjs supabase/migrations/0001_init.sql supabase/migrations/0002_v3.sql
   node scripts/db-apply.mjs supabase/tests/rls.sql
   ```
5. `npm run dev` and open http://localhost:3000

Tests: `npm test` (Vitest). Lint: `npm run lint`.

## How it's built

- **Next.js 16** (App Router, server actions, `proxy.ts`), **React 19**, **Tailwind 4**
- **Supabase**: Postgres with row-level security on every table, anonymous guest accounts, private storage
- **Google Gemini** (free tier) via `@google/genai`, with JSON-schema structured output validated by zod, a response cache and a per-user daily limit
- **react-force-graph-3d / three.js** with bloom post-processing for the map
- **pdf.js** extracts text in the browser
- Diagnosis grading is local (no AI call per answer): about one AI call per concept, so it stays within free limits

## Privacy and safety

- Uploaded PDFs live in a private bucket readable only by their owner. Pilot copies include extracted text, never files.
- Pilot participants are anonymous guests labelled P1, P2…; the consent screen asks under-18s to tell a parent or guardian.
- AI output can be wrong. Lessons cite note pages so students can check; quizzes and diagnoses are scored objectively.

## AI tools used to build this

- **Google Gemini** powers the product features above.
- **Claude Code** (Anthropic) was used as a coding assistant to write and test much of the code, under the team's direction.
