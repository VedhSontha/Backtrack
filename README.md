<h1 align="center">
  <a href="https://backtrack-theta.vercel.app/try">
    <img src="docs/gallery/backtrack.gif" width="100%" alt="Backtrack — Find the gap behind the gap. The map traces slope back to fractions, then lights up the path to rate of change.">
  </a>
</h1>

<p align="center">
  Backtrack turns your notes into a <strong>3D concept map</strong> and uses a few questions to find the skill to practise first.
</p>

<p align="center">
  <strong><a href="https://backtrack-theta.vercel.app/try">Try the five-minute demo</a></strong>
  &nbsp; · &nbsp; <a href="https://backtrack-theta.vercel.app/login">Use your own notes</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
</p>

## Two students, one slope problem

What's the slope of the line through `(1, 2)` and `(9, 8)`? The line rises 6 units over a run of 8, so the answer is `6/8 = 3/4`.

Two students get it wrong for different reasons.

- `8/6 = 4/3` — One student divides the run by the rise. They need to revisit **slope**.
- `6/8 = 3/8` — The other sets up the slope correctly but halves only the numerator. They need to revisit **fractions**.

Backtrack uses each answer and the student's confidence to choose the next question. Here's how the second student's session can play out.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/gallery/04-root-cause.png"><img src="docs/gallery/04-root-cause.png" alt="Root Cause points to fractions and rules out reading graphs and rearranging equations."></a>
      <br><strong>Diagnosis</strong><br>
      The student simplifies only the top of the fraction.
    </td>
    <td width="50%" valign="top">
      <a href="docs/gallery/06-fixed.png"><img src="docs/gallery/06-fixed.png" alt="The student passes both fraction checks and answers a fresh slope question correctly."></a>
      <br><strong>Retest</strong><br>
      After practising fractions, the student solves a new slope problem.
    </td>
  </tr>
</table>

**[Try the slope question →](https://backtrack-theta.vercel.app/try?topic=slope)** &nbsp; No account or upload needed.

## Study with your own notes

Upload a PDF or paste notes. Explore the connections in 3D or switch to a list. Select a concept to see its prerequisites and the topics that build on it.

[![Backtrack's calculus map with Slope selected. Fractions is marked as a gap, while Reading graphs and Rearranging equations are understood.](docs/gallery/08-map.png)](docs/gallery/08-map.png)

1. **Trace a mistake.** Choose **Why am I stuck on this?** to start a Root Cause diagnosis. If you already have a worked solution, **Mistake X-ray** can trace a photo of your work to the first step that went wrong.
2. **Rebuild the missing skill.** Read a short lesson with a worked example and three checks. Follow the page references back to your PDF to verify the explanation.
3. **Explain it back.** In **Teach-Back**, type or speak an explanation to an AI classmate, review what you missed, and ask follow-up questions. In **Find the Flaw**, spot a planted mistake in someone else's solution.
4. **Check what sticks.** Quick checks revisit mastered concepts after 1, 3, 7 and 14 days. Review or delete recurring mix-ups in **Memory**, and plan study tasks and exam dates in **Planner**.

### Run a classroom pilot

Create a pilot, review the two quizzes, and share the join code. Participants join as anonymous guests, give consent, take quiz A, study with Backtrack, then take quiz B and rate the diagnosis. The results page shows which scores improved, stayed the same, or fell. The second quiz measures performance immediately after the session. Longer-term retention needs a later check.

## Run locally

Use Node.js 24 and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000/try](http://localhost:3000/try). The calculus demo uses [built-in questions and lessons](lib/demo), so you can try the diagnosis, lesson and retest without an account, database or API key.

### Enable uploads, saved progress and AI features

1. Create a Supabase project. Enable email/password sign-in and anonymous sign-ins for guest and pilot sessions. Email confirmation can stay enabled.
2. Copy [`.env.example`](.env.example) to `.env.local` in the repository root. In PowerShell, run `Copy-Item .env.example .env.local`. On macOS or Linux, run `cp .env.example .env.local`.
3. Fill in the following values. Keep `.env.local` out of Git.

| Variable | What to use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key for the same project |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key |
| `SUPABASE_DB_URL` | Postgres session pooler connection string for the database setup script |
| `GEMINI_API_KEY` | Server-side API key from [Google AI Studio](https://aistudio.google.com/) |

Apply both migrations in order to the new database, then run the row-level security checks. The checks roll back their test data.

```sh
node scripts/db-apply.mjs supabase/migrations/0001_init.sql supabase/migrations/0002_v3.sql
node scripts/db-apply.mjs supabase/tests/rls.sql
```

Restart `npm run dev`, open [localhost:3000/login](http://localhost:3000/login), and start as a guest or sign in. Create a subject and add notes to build your first map.

## How it works

Backtrack uses Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4. Vercel hosts the app. Supabase provides authentication, Postgres and private file storage.

| Area | Implementation |
| --- | --- |
| [Notes](lib/pdf) and [concept graph](lib/graph) | PDF.js extracts text in the browser. Gemini proposes concepts and prerequisites. The graph code computes dependencies and layout for the Three.js map. |
| [Diagnosis](lib/rootcause/engine.ts) | Each wrong option carries a misconception label. The engine grades against a fixed key and chooses the next question locally, so each answer needs no extra model call. |
| [AI requests](lib/ai) | Zod validates structured responses. The app caches results, limits daily requests and tries fallback models when the primary model is busy. |
| [Review schedule](lib/retention.ts) and [pilot scoring](lib/pilot.ts) | TypeScript functions schedule reviews and score matched quizzes against answer keys. |

### Data and privacy

Supabase stores PDFs in a private bucket and uses row-level security to restrict access. Backtrack sends relevant note text to Gemini for generation. An optional OpenRouter backup requires `OPENROUTER_API_KEY` and user opt-in. Pilot copies include extracted text, so check the notes for personal details before sharing a pilot.

### Development checks

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build locally |

---

Built for the **AI in Education** track at **Ryze Hacks 2026**. Claude Code assisted the team with implementation and testing.
