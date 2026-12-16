# Backtrack — Devpost draft

> Draft for the submission form. Fill in every `TODO` with real data. **Do not invent pilot results**: paste the summary from the pilot results page, including runs that didn't improve.

## Inspiration
When a student is stuck on the chain rule, the real problem is usually two or three steps underneath: fractions, slope, what a function even is. Teachers can't diagnose that for every student, and a mark scheme only sees the final answer. Two students can get the same question wrong for completely different reasons.

## What it does
Drop in your notes. Backtrack builds a 3D map of how the ideas depend on each other, then runs an adaptive **Root Cause** diagnosis: multiple-choice questions where every wrong option is tied to a specific misconception, plus a "how sure are you?" tap. It goes deeper only where you're shaky and names the missing foundation, what fixing it unlocks, and the path back up.

That leads into one connected loop: a lesson from your own notes → **Teach-Back** (explain it to an AI classmate, typed or spoken) → **Find the Flaw** (catch planted mistakes) → spaced quick checks at 1, 3, 7 and 14 days. **Mistake X-ray** starts the loop from a photo of wrong working. Backtrack remembers each student's recurring mix-ups and aims later questions at them. A planner keeps subjects, topics, exam dates and to-dos in one place.

## Did it work? (pilot)
TODO: paste the summary from /app/pilot/[id] ("Copy summary"). Include: how many joined, how many completed, average before/after, how many improved / same / worse, and the "was the diagnosis right?" answers. State the limits: small sample, no control group, post-quiz straight after the session.

## How we built it
Next.js 16 + React 19 + Tailwind 4 on Vercel; Supabase (Postgres with row-level security, anonymous guest accounts, private storage); Google Gemini (free tier) with JSON-schema structured output validated by zod; react-force-graph-3d / three.js with bloom for the map; pdf.js in the browser. Diagnosis grading is local, so a full Root Cause run costs about one AI call per concept and stays within free limits. 331 unit tests cover the diagnosis engine, unlock/recovery path, retention schedule, pilot scoring and the public demo (no answer letter is right more than half the time; a retest never repeats a question).

## Challenges
- Making the diagnosis adaptive but cheap: tagging every wrong option with a misconception so answers are graded instantly without an AI call.
- Keeping answer keys (Find the Flaw, pilot quizzes) on the server only.
- Honest measurement: designing matched before/after quizzes marked objectively, not by the AI.

## Accomplishments
TODO

## What we learned
TODO

## What's next
Sharing study stacks between classmates, teacher views of class-wide root causes, more languages.

## Built with
nextjs, react, typescript, tailwindcss, supabase, postgresql, google-gemini, three.js, vercel

## AI tools used
Google Gemini (in the product). Claude Code by Anthropic as a coding assistant while building.

## Submission checklist
- [ ] Demo video ≤ 3 minutes (suggested story: two students, same question, different root causes)
- [ ] Public repo link and live demo link
- [ ] Ryze Submission ID: RYZE-TODO
- [ ] Opt in to the AI in Education track prize
