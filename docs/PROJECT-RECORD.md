# Backtrack: the complete project record and handoff

> **One line:** Backtrack turns a student's own notes into a 3D map of how the ideas depend on each other, then finds the *missing foundation* behind the topic they're stuck on, teaches it, checks it, and keeps checking it over the following days.
>
> **Tagline:** Find the gap behind the gap.

This document has two parts.

- **Part 1, the project record:** the hackathon, the rubric, the problem, what we aimed for, what we built, how it works, how it was checked, what the outside review said, and everything that is left.
- **Part 2, the handoff:** what the next person (or AI agent) needs to pick up the work without asking anything. It starts at [Part 2](#part-2-handoff).

---

## Contents

**Part 1: project record**

1. [Snapshot](#1-snapshot)
2. [The hackathon](#2-the-hackathon)
3. [The judging rubric](#3-the-judging-rubric)
4. [The problem statement](#4-the-problem-statement)
5. [Ideas we considered, and why Root Cause won](#5-ideas-we-considered-and-why-root-cause-won)
6. [What we aimed for](#6-what-we-aimed-for)
7. [Constraints and rules we set ourselves](#7-constraints-and-rules-we-set-ourselves)
8. [What we built: every feature](#8-what-we-built-every-feature)
9. [How the diagnosis works, exactly](#9-how-the-diagnosis-works-exactly)
10. [The learning loop and user journeys](#10-the-learning-loop-and-user-journeys)
11. [Architecture](#11-architecture)
12. [Design system](#12-design-system)
13. [Privacy, safety and honesty](#13-privacy-safety-and-honesty)
14. [Testing and verification](#14-testing-and-verification)
15. [Timeline and commit history](#15-timeline-and-commit-history)
16. [The outside review and what we fixed](#16-the-outside-review-and-what-we-fixed)
17. [Rubric self-assessment](#17-rubric-self-assessment)
18. [What is left to do](#18-what-is-left-to-do)
19. [Demo video plan](#19-demo-video-plan)
20. [Submission checklist](#20-submission-checklist)
21. [Risks and how to handle them](#21-risks-and-how-to-handle-them)
22. [Every decision we made (rulings log)](#22-every-decision-we-made-rulings-log)
23. [Known limits and cut features](#23-known-limits-and-cut-features)

**Part 2: handoff**

- [H1. Read this first](#h1-read-this-first)
- [H2. Rules that must not be broken](#h2-rules-that-must-not-be-broken)
- [H3. Current state in one screen](#h3-current-state-in-one-screen)
- [H4. Set up and run](#h4-set-up-and-run)
- [H5. Where everything lives](#h5-where-everything-lives)
- [H6. How to make common changes](#h6-how-to-make-common-changes)
- [H7. Gotchas that already cost time](#h7-gotchas-that-already-cost-time)
- [H8. Next steps, in order](#h8-next-steps-in-order)
- [H9. Verification commands](#h9-verification-commands)
- [H10. Who decides what](#h10-who-decides-what)
- [H11. Skills used, and where they live](#h11-skills-used-and-where-they-live)

---

# Part 1: project record

## 1. Snapshot

| Item | Value |
|---|---|
| Project | **Backtrack** (renamed from Rootmap on 16 Dec 2026 at the user's request; commits before that use the old name) |
| Hackathon | **Ryze Hacks 2026**, https://ryzehacks.devpost.com/ |
| Track | **AI in Education** (main). It also touches Accessible Education (Hindi toggle, readable font, text size, reduce motion) and Wellbeing & Productivity (planner). |
| Track prize | "Best AI in Education". **Opt-in**: it must be ticked on the submission form. |
| Deadline | **Thu 17 Dec 2026, 11:45 PM PST = Fri 18 Dec 2026, 1:15 PM IST.** Aim to submit by noon IST Friday. |
| Repo folder | `C:\Users\vedhr\CODES\Ryze hack` |
| Git branch | `build/backtrack` (all work is here; **no remote yet**, nothing has been pushed) |
| Last commit | The rename to Backtrack (16 Dec 2026), after all review fixes in `45de17c` (sections 16.3 and 16.4). Nothing uncommitted except five third-party skill folders in `.claude/skills/` |
| Tests | **331 passing** across 32 test files (Vitest). Type-check and lint clean. Production build passes. |
| Budget | **₹0.** Everything runs on free tiers: Google Gemini free API, Supabase free project, Vercel free hosting. |
| Live status | **Connected 16 Dec 2026** (Supabase in Singapore, Gemini key accepted). Live and working: guest sign-in, email sign-up, dashboard, creating a subject, PDF upload and storage. Building a map works since the format fix (section 16.5): the user's 60-page embedded systems notes became a 29-concept map. **But `gemini-3.8-flash` is overloaded right now**: that build took 3.4 minutes, and test calls took 2–4 minutes or failed with 503 "high demand". The AI routes stop at 60 s on Vercel (`maxDuration`), so speed must be solved before deploying; the choice (another model through `GEMINI_MODEL`, a longer limit, or both) is the user's. |
| Outside review score | **76 / 100**, then **84 / 100** on the second review. Later reviews gave findings without a new score; all code findings are fixed (sections 16.3, 16.4). See [section 16](#16-the-outside-review-and-what-we-fixed). |

---

## 2. The hackathon

### 2.1 Hard facts (from the Devpost overview and rules, read 15 Dec 2026)

- **Submit on Devpost** with your **Ryze Submission ID** (format `RYZE-XXXXXX`, from ryzeapp.org/hackathon). Without the ID the project may not be judged.
- **Required in the submission:**
  - a description: the problem and who it helps
  - a **demo video of 3 minutes or less**, on YouTube or Vimeo, showing the project working
  - a **public repo or live demo link**
  - a **list of the tools, APIs and AI models used**
  - screenshots are optional
- **Must be built during the event.**
- **AI coding tools are allowed**, but you must **say honestly how you used them**.
- **No API keys in the repo.**
- About 624 participants.

### 2.2 The judges

Mostly senior engineers (Microsoft, Dropbox, Oracle, Experian), plus an AI product manager, a Mozilla PM, a UC Santa Cruz researcher, and Ryze's co-founder and head of wellbeing.

What that means for us:

- Engineers will look for a **real AI pipeline**, not a chat box around one prompt.
- They will try to break things: empty input, odd devices, no graphics card, slow networks.
- The researcher and the AI PM will care whether the learning claims are **honest and measured**.

---

## 3. The judging rubric

| Criterion | Marks | What the top band asks for | What the bottom band looks like |
|---|---|---|---|
| **Innovation & Creativity** | 20 | "Highly original and clearly different from existing tools" | Copying an existing tool scores 0–5. "Common idea, minor twists" scores about 6–11. |
| **Impact & Relevance** | 25 | "Clear, significant impact"; could help many students | Vague or niche benefit |
| **Technical Execution** | 25 | "Fully working, solid and well built" | Half-working features, crashes, broken links |
| **Design & UX** | 15 | Polished, intuitive, **works for different kinds of learners** | Generic, hard to use, one kind of learner only |
| **Presentation & Demo** | 15 | The video and write-up clearly explain the problem, the solution and how it works | Unclear video, missing write-up |
| **Total** | **100** | | |

**Key reading of the rubric:**

- **50 of the 100 marks are Impact + "it really works".** A narrow tool that works end to end beats a broad one that half works.
- The organisers' own example ideas (study buddy, AI tutor, flashcards or quizzes from notes) are what most entrants will build. Those land in the "common idea" band for Innovation. We avoided them as the core idea.
- "Works for different kinds of learners" in Design is why we added Hindi, a readable font, text size, reduce motion, a list view of the map and voice input.

---

## 4. The problem statement

### 4.1 The problem in one paragraph

When a student is stuck on a topic, say the chain rule, they re-study the chain rule. But the real problem is often **two or three steps underneath**: fractions, or what a slope means, or what a function is. Gaps compound. Study tools explain whatever topic you ask about, and a mark scheme only sees the final answer, so **nothing looks backwards to find the missing foundation**. Teachers know this, but can't diagnose it for every student.

### 4.2 The example we use everywhere ("two students")

> Find the slope of the line through (1, 2) and (9, 8). The answer is 3/4.
>
> - **Student A** writes **4/3**: they flipped rise and run. That is a slope misconception.
> - **Student B** writes **3/8**: they got the rise right but then divided wrongly. That is a **fractions** problem.
>
> A mark scheme gives both students the same zero. Backtrack gives them different next steps.

This example drives the landing page, the demo and the video.

### 4.3 Who it helps

- **Students** (school and early university) studying subjects with prerequisite chains: maths, physics, chemistry, economics, programming. Every one of these has chains.
- **Self-learners** working from their own notes or a textbook PDF.
- **Teachers and tutors**, through pilot mode (a before/after study) today, and class-wide root causes later.

### 4.4 Why now and why AI

- Large language models can now read a student's own notes, pull out the concepts and the "you need this first" links, and write questions whose **wrong options are each tied to a named misconception**. That makes an adaptive diagnosis possible without a hand-built question bank for every subject.
- The diagnosis itself is graded **locally** (no AI call per answer), so it is fast, objective and fits the free tier.

### 4.5 The learning science behind it (for the write-up)

- **Mastery learning:** fix the prerequisite before moving on.
- **Confidence-based assessment:** a right answer that was a guess is not understanding; a wrong answer given with certainty is the most important kind to fix.
- **Retrieval practice and spacing:** checks 1, 3, 7 and 14 days after mastering a concept.
- **The protégé effect / Feynman technique:** explaining it to someone else (Teach-Back).
- **Erroneous examples:** finding planted mistakes in a worked solution (Find the Flaw).

(Cite real sources in the Devpost write-up only after checking them. None are quoted here.)

---

## 5. Ideas we considered, and why Root Cause won

From `IDEAS.md` (15 Dec). Scores are our own estimates at the time.

| Idea | Innovation /20 | Impact /25 | Doable in 2.5 days | Demo punch |
|---|---|---|---|---|
| **1. Root Cause**: finds the gap behind the gap ⭐ | 17 | 23 | Yes | Very high |
| 2. Find the Flaw: catch the AI's planted mistakes | 18 | 20 | Yes, easiest | Medium |
| 3. Teach-Back: you teach, the AI plays a confused student | 14 | 21 | Risky (voice) | High |
| 4. Mistake X-ray: photo of wrong working, diagnosed | 15 | 22 | Yes | High |
| 5. Exit-Ticket Triage (teacher side) | 16 | 22 | Medium | Medium |

**Decision:** Root Cause as the core, with Find the Flaw, Teach-Back and Mistake X-ray as parts of one connected learning loop around it. Exit-Ticket Triage was cut (see [section 23](#23-known-limits-and-cut-features)).

**Why it wins:** tutors explain the topic you ask about; Backtrack diagnoses *which* topic you should have asked about. The graph lighting up step by step and stopping on "Fractions" is a strong 20-second demo moment.

---

## 6. What we aimed for

### 6.1 The intent (from the design spec)

A study platform for students. You sign in, add your subjects and drop in your study materials. Backtrack turns them into a 3D map of every concept, laid out by what you need to know first. The map is the heart of the app: the learning tools act on its concepts, and a planner keeps track of your actual study life. Backtrack **remembers** you across sessions: what you've mastered, the mistakes you keep making, and when your exams are.

### 6.2 The v3 aim (agreed 15 Dec, overrides the earlier plan)

> Evidence that Backtrack knows **why** a student is struggling, **what** to learn next, and **whether** they learned it.

Priority order agreed with the user:

1. Login, subjects, topics, basic planner
2. Upload → 3D map
3. **Root Cause v2** + unlock view + recovery path
4. **Connected learning flow**
5. **Retention reviews**
6. **Pilot mode**, live for 5 students
7. Landing page, memory page
8. Sharing (only if time)

### 6.3 Goals

- One product with one look, built around the map, where every feature feeds the same picture of what you know.
- Sign-in with saved data, and a **guest mode** so judges can try everything without signing up.
- Every feature fully working before the next one starts (Technical Execution is 25 marks).
- Anything the AI shows as "from your notes" cites a real page.
- A beautiful, interactive interface: loading screen, landing page, 3D, smooth motion, accessible.
- A **real pilot with 5 students**, reported honestly.

### 6.4 Non-goals

- Real-time collaboration, comments, friend lists.
- Native mobile apps (the web app is responsive).
- Reading scanned or handwritten PDFs (only X-ray photos use vision).
- Google sign-in.

### 6.5 Anti-goals (a failure even if it "works")

- The AI inventing content and presenting it as from the student's notes.
- Lots of features that half work. Cut rather than ship broken.
- A login screen blocking judges.
- Publishing someone's uploaded PDFs.
- Storing real students' names anywhere.
- **Inventing pilot results.**

---

## 7. Constraints and rules we set ourselves

These come from the user during the project. Several are quoted exactly because they must not drift.

| Rule | Source | Where it shows up |
|---|---|---|
| Completely free: the user has ₹0 | User | Gemini free tier, Supabase free, Vercel free; per-user daily AI limits; caching |
| "Put the keys in a `.env.local` file in the project folder rather than pasting them into this chat." | Agreed with user | `.env.example` lists names only; `.env.local` is git-ignored |
| No API keys in the repo | Hackathon rules | Same |
| Don't collect personal data from real people without permission | User | Pilot is anonymous (P1–P5), guest accounts, a consent screen, a guardian note for under-18s |
| **Never invent pilot results** | User | Devpost draft keeps `TODO`s; landing page makes no outcome claims |
| Never publish uploaded PDFs; no real student names | Spec | Private storage bucket; pilot copies text only, never files |
| Disclose AI coding tools honestly | Hackathon rules | README and Devpost draft name Claude Code |
| About Gemini's under-18 terms: "leave this issue its fine" and "don touch geminis anythiing" | User, explicit | **Nothing Gemini-related (model, prompts, settings) is to be changed** |
| Skills could be downloaded "without asking" (read them first, run no scripts) | User | Design skills were read only |
| Colours: aubergine + mint scheme, "but use beige instead of white and indigo instead of pink", then "dont use purple as main color actually use beige" | User | Beige is the main colour; see [section 12](#12-design-system) |
| "make it look less AI" | User | Anti-AI design pass; see [section 12.5](#125-the-less-ai-pass) |

---

## 8. What we built: every feature

**Status key:**

- ✅ **Built and checked in the browser** (with sample data where the database or AI is needed)
- 🔌 **Needs the live check**: the code is done but has not run against the real Supabase or Gemini yet
- ✂️ **Cut**

| # | Feature | What it does | Status |
|---|---|---|---|
| 1 | **Loading screen** | The Backtrack mark draws itself while concept dots gather; skipped on repeat visits in the same tab; fades under reduced motion. Beige background, indigo dots. | ✅ |
| 2 | **Landing page** `/` | Extruded tilted headline "Find the gap behind the gap."; a **clickable 3D hero map** (click any concept and the taped card shows that concept's root cause and lights the path back); the two-students example; "How it works" as a list beside one turnable 3D object per step; honest FAQ; pilot method (no results claimed). | ✅ |
| 3 | **Public demo** `/try` | **No account.** A full learning cycle on a sample calculus map: (1) find the cause, (2) a short lesson with 2 checks, (3) try again with **new questions never seen before** (a separate retest bank), checking the lesson's concept first when its checks failed, and ending on a **journey card** (Before, Practised, After) that only claims what the answers show. 16 concepts, 32 diagnostic questions, 32 retest questions and 16 lessons, all hand-written; options shuffled so no letter is always right. The welcome collapses to a slim header once a topic is picked, so the question fits on a phone screen. `/try?topic=slope` starts straight on the landing page's example. No AI calls, nothing saved. | ✅ |
| 4 | **Sign-in** `/login` | Email + password, or **Continue as guest** (Supabase anonymous sign-in). A guest can upgrade to email later in Settings. | 🔌 |
| 5 | **Dashboard** `/app` | A "next move" hero: your weakest foundation (or what to diagnose next), why it matters ("Fix this and 6 concepts above it stop being blocked"), the main button, a small 3D map, a mastery strip; then subjects as a ruled list, "Coming up" exams, today's to-dos, reviews due, and a guest banner. | ✅ layout (sample data) · 🔌 live |
| 6 | **Subjects and topics** `/app/subjects`, `/app/subjects/[id]` | Add a subject (name, colour, icon); topics with status (not started / in progress / done), checkboxes, notes; materials panel (upload PDF or paste text); exams for the subject; progress bars. | ✅ layout · 🔌 live |
| 7 | **Upload → concept map** | PDF text is extracted **in the browser** (pdf.js), capped at 60 pages / 120,000 characters with a warning. The AI pulls out 20–40 concepts with "needed first" links, a 2-line summary, source pages and a `fromNotes` flag. Loops are broken by dropping the weakest link. Optionally adds the concepts as topics. | 🔌 (code + tests done) |
| 8 | **3D concept map** `/app/map/[id]` | Glowing nodes with bloom, particles flowing along links; foundations first (left to right on wide screens, bottom to top on phones), each concept pinned near one plane facing the camera so the map fills the frame; **HTML labels** at a fixed readable size (12–14 px by frame width, never blurred by the glow), and labels that would overlap give way to more important ones (selected, path, gaps, shaky, best connected); hover lights a concept's whole chain; a highlighted path (the root cause on the landing page, Now/After, the end of a diagnosis) dims everything else; click flies to it head-on and opens a side panel (a bottom sheet on phones); search; **Now / After toggle** showing what fixing the root unlocks; "Show the whole map"; legend; **list view** of the same map. Re-frames itself while the layout settles, until touched. Falls back to the list when WebGL is unavailable. The landing hero sways gently instead of spinning. | ✅ (sample data) |
| 9 | **Root Cause diagnosis** `/app/map/[id]/rootcause` | Adaptive multiple-choice diagnosis with a "how sure are you?" tap; digs down only where needed; reports a **confirmed root cause**, a **likely weak spot**, or **uncertainty**, honestly. Shows what fixing it unlocks, a time estimate, the path back, and a review of every answer at the end. Details in [section 9](#9-how-the-diagnosis-works-exactly). | ✅ (sample questions) · 🔌 live AI questions |
| 10 | **Unlock view and recovery path** | "Fixing **Fractions** unlocks **6** concepts"; the ordered path from the root back up to the starting concept; about 12 min per gap/untested concept and 6 min per shaky one ("rough estimate"); each step links to a lesson; "Add to my planner". | ✅ |
| 11 | **Lesson** `/app/map/[id]/lesson` | Key idea, explanation in plain words, worked example, **page citations only for pages actually given to the AI**, then 3 quick checks with confidence. Moves a gap up to "shaky" at most (never straight to green). | ✅ (sample) · 🔌 live |
| 12 | **Teach-Back** `/app/map/[id]/teachback` | Explain the concept to an AI "classmate", typed or **spoken** (browser speech-to-text). The classmate asks naive follow-ups; the end report says what was right, what was skipped and what was wrong. | ✅ (sample) · 🔌 live |
| 13 | **Find the Flaw** `/app/map/[id]/flaw` | A worked solution with 1–2 planted mistakes based on the student's own misconceptions. The student picks the wrong lines; the answer key stays on the server. Passing turns the concept green, shows a "mastered" moment and leads to a **retest of the original concept**. | ✅ (sample) · 🔌 live |
| 14 | **Mistake X-ray** `/app/xray` | Photograph wrong working (downscaled to 1600 px JPEG in the browser); the AI transcribes it, finds the first broken line, names the belief behind it, links to the concept underneath and offers Root Cause from there. | 🔌 |
| 15 | **Quick checks (retention)** `/app/review` | When a concept turns green it gets checks at **1, 3, 7 and 14 days**. One question each; a miss or a guess drops it to shaky and restarts the ladder. A clearly labelled "Load demo reviews" button in Settings makes a few due now. | ✅ (sample) · 🔌 live |
| 16 | **Memory** `/app/memory` | Shows every remembered mix-up, strength and session in plain words; each can be deleted, or "Forget everything". The AI reads the most relevant items when writing questions and lessons. | 🔌 |
| 17 | **Planner** `/app/planner` | Month calendar with exam/quiz/deadline events coloured by subject, countdowns, to-dos with due dates and subject links. | ✅ layout · 🔌 live |
| 18 | **Settings** `/app/settings` | **English / Hindi**, **readable font**, **text size**, **reduce motion**, upgrade a guest to an email account, sign out, demo tools (labelled, e.g. "Load demo reviews"). No display-name editing yet. | ✅ |
| 19 | **Pilot mode** `/app/pilot`, `/pilot/[code]` | An honest before/after study. See 8.1 below. | ✅ screens (sample rows) · 🔌 live |
| 20 | **Developer previews** `/dev/*` | `/dev/dashboard`, `/dev/map`, `/dev/learn`, `/dev/rootcause`, `/dev/pilot`, `/dev/subject`: screens with sample data, **return 404 in production**. Used for all browser checks so far. | ✅ |
| 21 | Sharing study stacks (`/explore`, `/s/[slug]`) | Publish a subject's map and topics; copy someone else's. Tables exist (`stacks`), UI not built. | ✂️ (if-time, not started) |
| 22 | Exit-Ticket Triage (teacher mode) | Group a class's answers by misconception. Table exists (`class_answers`), UI not built. | ✂️ (cut in v3) |
| 23 | "Plan my revision" AI | Spread to-dos for weak topics before an exam. | ✂️ (cut in v3) |

### 8.1 Pilot mode in detail

**Organiser (you):**

1. Build a map from real notes.
2. Create a pilot from that map. **New:** you must tick "I'm allowed to share this subject's notes with the participants", because each participant gets a private copy of the map and of the **text** extracted from the subject's notes (never the PDF files). This is also checked on the server.
3. The AI drafts **two matched multiple-choice quizzes**, A and B, **6 questions each**, on the same concepts with different questions, each with an answer key. You review and can edit both before starting.
4. Share the pilot code.
5. Watch the results page: every participant's before and after score, the root cause found, confident mistakes, and their feedback. **Every run is shown, including ones that didn't improve.** Export CSV or copy a summary (the summary always states the limits: small sample, no control group, post-quiz straight after the session).

**Participant:**

1. Opens `/pilot/[code]`, reads the **consent screen** ("No personal information is collected. You can stop at any time. If you're under 18, a parent or guardian should know you're taking part." It also says answers go to Gemini, and that the lessons use notes shared by the organiser).
2. Becomes an anonymous guest labelled **P1, P2…**
3. **Quiz 1** (set A). Scored on the server; the browser never gets the answer key.
4. **Root Cause** on the concept with the most wrong answers (ties go to the more foundational concept). **If the quiz was perfect, no weak concept is invented: the student picks the topic that feels hardest.**
5. **Lesson** on the root cause (or the diagnosed topic when no gap was confirmed).
6. **Teach-Back.**
7. **Quiz 2** (set B).
8. **Feedback**: "Was the diagnosis right?" (yes / partly / no) and an optional comment.

The stage is stored on the server, so a refresh or a second tab can't skip or repeat a step.

---

## 9. How the diagnosis works, exactly

This is the heart of the product and the part judges will poke at. Code: `lib/rootcause/engine.ts` (11 tests), UI: `components/learn/RootCauseRunner.tsx`.

### 9.1 Questions

- Each concept has a **main question** and a **follow-up from a different angle**, both multiple choice.
- **Every wrong option carries a misconception tag and a one-sentence description** of the belief behind it (for example `run-over-rise`: "Puts the run on top: run over rise").
- Grading is **local and instant**: about **one AI call per concept** (to write the two questions), none per answer. Questions are cached on the server for 3 days per concept and **round**. Each finished diagnosis moves its concepts to a new round, so a **retest gets fresh questions** while a reload mid-run keeps the same ones.
- Answers are **not revealed during the run** (so a follow-up isn't answered with a hint). The end screen shows every question, your choice, the right answer, and the belief your choice usually comes from.

### 9.2 The confidence tap

Every answer gets **Sure / Not sure / Guessing**.

### 9.3 The rules (current, after the honesty fix)

| What happened on a concept | Result | What happens next |
|---|---|---|
| Right and Sure | **understood** | Don't go below it |
| Right but Not sure | **shaky**, recorded as **uncertainty** (since the second review) | Nothing below to chase; never reported as a confident pass |
| Right, but Guessing | treated as partly right | Ask the follow-up |
| Guessed right, then right again (**even if guessed again**) | **shaky**, recorded as **uncertainty** | Nothing below to chase |
| Wrong, then right on the follow-up | **shaky**, recorded as a **slip** | **Still check what's underneath** (a slip can come from a weaker foundation) |
| Wrong, then only a lucky guess right | **gap** | Go down into its prerequisites |
| Wrong, then wrong again | **gap** | Go down into its prerequisites |
| Wrong, and the same misconception is already in memory twice | **gap** straight away | Go down |
| Wrong and **Sure** | flagged as a **confident misconception** | Shown prominently: "You were sure, but wrong, about…" |

- **At most 8 concepts per run.** A follow-up counts as a question, not a new concept.
- Concepts shown to be understood recently are skipped.

### 9.4 What the result screen can claim

`outcome()` in the engine decides, from strongest evidence to weakest:

1. **Confirmed root cause** ("Your root cause is Fractions"): the most foundational **gap** whose own prerequisites were all understood. If the 8-concept cap was hit first, the most foundational gap found.
2. **Likely weak spot, not confirmed**: no gap, but a **slip** (wrong then right) with nothing wrong underneath. Next step: a short lesson.
3. **No gap found, but you weren't sure**: every answer right, but some were guesses or "Not sure". Next step: explain it (Teach-Back).
4. **No gap found**: every answer right and "Sure". Only then does the screen say "correctly and confidently". Next step: Teach-Back.

Lesson checks say "N of M right" and, separately, how many of those were right without being sure (`summarizeChecks` in `lib/checks.ts`). Passing a lesson still needs two right answers that weren't guesses.

**Before the fix**, cases 2 and 3 were both shown as "Your root cause is…". The outside reviewer found that every one of the 16 sample topics produced a confident root cause from two correct answers. See [section 16](#16-the-outside-review-and-what-we-fixed).

### 9.5 Verified replays (the two-students example, in the real `/try` page)

| Student's answers | Backtrack now says |
|---|---|
| 4/3, then right on the follow-up, everything underneath right | "Most likely weak spot, not confirmed: **Slope**" |
| 3/8, then right on the follow-up, then fraction questions wrong | "Your root cause is **Fractions**" |
| Guessed right on Chain rule, then right again | "No gap found, but you weren't sure" |

### 9.6 Unlocks and the path back

- `unlocks()` counts the concepts that depend on the root (directly or indirectly) whose **other** prerequisites are already green or amber. Untested prerequisites block the claim, so the number is never inflated.
- `recoveryPath()` is the ordered route from the root up to the starting concept.
- `estimateMinutes()`: 12 min per gap or untested concept, 6 per shaky one, 0 per understood one. Always labelled "rough estimate".

---

## 10. The learning loop and user journeys

### 10.1 The loop

```
 Mistake X-ray ──► Root Cause ──► Lesson ──► Teach-Back ──► Find the Flaw ──► concept turns green
   (photo)        (find the gap)  (from your   (explain it)   (spot planted        │
                                   notes)                      mistakes)           ▼
                                                                          Retest the concept you
                                                                          started from (fresh questions)
                                                                                   │
                                                                                   ▼
                                                                  Quick checks at 1, 3, 7, 14 days
```

- One **"Next step"** bar after every result carries the student forward (`lib/flow.ts`, 7 tests).
- Any step that goes badly sends the student back to the lesson.
- Every step writes **mastery** and **memory**. If a save fails, a notice says "Your progress didn't save" with **Try saving again**.
- A journey stepper in the learning header shows "Step 2 of 5" style progress.

### 10.2 Journey A: a judge with 5 minutes (no account)

1. Lands on `/`, clicks a concept on the 3D map: the card shows that concept's root cause.
2. Clicks **Try a live diagnosis** → `/try`.
3. Picks "Slope", answers a few questions with confidence taps.
4. Sees "Your root cause is Fractions", what it unlocks, and the review of every answer.
5. Clicks **Learn Fractions now** → a short lesson and 2 checks.
6. **Try again** → the diagnosis re-runs with a different question first → "No gap found".
7. Sees "Do this with your own notes" → **Start free**.

### 10.3 Journey B: a student with their own notes

1. Continue as guest (or sign up) → add a subject → upload a PDF → **Build map**.
2. Dashboard says what to do next → Root Cause → lesson → Teach-Back → Find the Flaw → green.
3. Days later: quick checks appear on the dashboard.

### 10.4 Journey C: a pilot participant

See [8.1](#81-pilot-mode-in-detail). About 25 minutes.

---

## 11. Architecture

### 11.1 Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.5.1** (App Router, server actions, Turbopack) | Version 16 renames `middleware.ts` to **`proxy.ts`**; params and searchParams are async. AGENTS.md says to read `node_modules/next/dist/docs/` before writing Next code. |
| UI | **React 19.3**, **Tailwind CSS 4.3** | House CSS in `app/globals.css` inside `@layer base` / `@layer components`, so Tailwind utilities override `.card`/`.btn` |
| Icons, motion | lucide-react, motion | |
| 3D | **react-force-graph-3d**, three.js 0.187, UnrealBloomPass + OutputPass | Plus a hand-built three.js scene for the "How it works" objects |
| Database / auth / storage | **Supabase**: Postgres with row-level security on every table, anonymous sign-in, private storage bucket | |
| AI | **Google Gemini** free tier via `@google/genai`; default model `gemini-3.8-flash` (`GEMINI_MODEL` can override) | JSON-schema structured output validated with **zod 4** |
| PDF | **pdf.js** (`pdfjs-dist`) in the browser | |
| Tests | **Vitest 5** | |
| Hosting (planned) | **Vercel** free | Not deployed yet |

### 11.2 The AI pipeline

Everything goes through **one function, `callJSON()`** in `lib/ai/client.ts`:

```
cache lookup ──► daily limit check ──► model call ──► parse + zod validation ──► cache store
   (ai_cache)      (50 guest /         (one retry on       (invalid → one retry,
                    150 account,        bad JSON or a 429)  then a friendly error)
                    per user per day)
```

- **Provider-neutral:** switching providers means changing `lib/ai/live.ts` only. (Not to be touched: see the Gemini rule.)
- **Dependencies are injected** (`setAIDepsForTests`), so cache, limits and 429 handling are unit-tested without the network (7 tests).
- **Cache lifetimes:** concept map 30 days (keyed by a hash of the notes), lesson 7 days, diagnostic questions 3 days per concept and round, review question 24 hours.
- **The daily-limit counter** can only be bumped by the server (`bump_ai_usage`, service role), so students can't reset their own limit.

**AI routes** (`app/api/ai/*/route.ts`): `map`, `diagnostic`, `lesson`, `teachback`, `flaw`, `xray`, `review`. Each checks the session, validates the body with zod, loads the relevant notes and memory on the server, and returns friendly errors.

**Prompts** live in `lib/ai/prompts/` (`map`, `diagnostic`, `lesson`, `teachback`, `flaw`, `xray`, `pilot`). **Schemas** in `lib/ai/schemas.ts`.

### 11.3 Database

Migrations: `supabase/migrations/0001_init.sql` and `0002_v3.sql`. Security tests: `supabase/tests/rls.sql`. **Not applied yet** (needs keys).

| Table | Holds | Notes |
|---|---|---|
| `profiles` | display name, language, preferences | Created by a trigger on new auth users (guest or email) |
| `subjects` | name, colour, icon, published | |
| `topics` | title, status, position, notes, linked `node_id` | |
| `materials` | filename, extracted text with page markers, pages, hash, `storage_path` | PDF itself in the private `materials` bucket under `{user_id}/…` |
| `maps` | title, nodes JSON, links JSON | |
| `mastery` | user, map, node, state, `review_step`, `review_due` | One row per user/map/node |
| `memories` | kind (misconception / strength / session), map, node, text, weight | Weight goes up when the same item repeats |
| `events` | exams, quizzes, deadlines | |
| `todos` | title, due date, subject, done | |
| `flaw_rounds` | planted answers for Find the Flaw | RLS on with **no user policy**: only the server reads it, so answer keys never reach the browser |
| `ai_usage` | per-user daily AI counts | Only the server can bump it |
| `ai_cache` | cached AI results | |
| `pilots` | organiser, map, title, code, test A, test B, status | |
| `pilot_runs` | participant label, stage, target, root, pre/post scores, confident misconceptions, feedback | Organiser can read runs of their own pilots |
| `stacks`, `class_answers` | sharing and teacher triage | Created but unused (features cut) |

Every user table has an `own_rows` policy: `user_id = auth.uid()`.

### 11.4 Folder map

```
app/
  page.tsx                  landing
  try/                      public no-account demo
  login/                    sign-in
  pilot/[code]/             participant flow (+ actions.ts)
  app/                      signed-in app (layout = AppShell)
    page.tsx                dashboard
    subjects/ planner/ memory/ review/ settings/ xray/ pilot/
    map/[id]/               map, rootcause, lesson, teachback, flaw (+ learn-actions.ts)
  api/ai/*/route.ts         AI routes
  dev/*                     sample-data previews (404 in production)
components/
  landing/  map/  learn/  dashboard/  pilot/  planner/  subjects/  upload/
  settings/ shell/ try/ ui/ auth/ brand/ memory/ providers/
lib/
  rootcause/   engine.ts (diagnosis), mcq.ts (question tidying), round.ts (retest rounds)
  graph/       dag.ts (loops, depths), unlock.ts (unlocks, path, minutes), chain.ts (hover chains)
  ai/          client.ts (callJSON), live.ts (Gemini), schemas.ts, context.ts, prompts/
  db/          maps, memories, learning, pilot, reviews, types
  demo/        calculus.ts (sample map), questions.ts (33 questions), lessons.ts (16 lessons)
  pdf/         extract.ts, chunk.ts, pages.ts
  supabase/    server, client, admin, env
  flow.ts focus.ts retention.ts mastery.ts pilot.ts planner.ts progress.ts i18n.ts image.ts speech.ts …
supabase/migrations, supabase/tests
scripts/db-apply.mjs        applies SQL files to the database
proxy.ts                    Next 16 request proxy (auth session refresh, route guards)
```

---

## 12. Design system

### 12.1 Colour

| Token | Value | Use |
|---|---|---|
| `--paper` / beige | `#efe5d3` | Main background |
| `--sand` | `#e7d9bf` | Hero bands, headers, footer; also `theme-color` |
| `--card` | light paper | Cards, panels |
| `--ink` | `#231c24` | Text, dark fills |
| `--ink-2` | `#4c4048` | Secondary text |
| `--muted` | `#5c5055` | Quiet text (darkened to pass 4.5:1 contrast) |
| `--plum` | `#2a2330` | Now near-black ink (the token name is historical) |
| `--night` | `#1d1820` | The 3D map window: the only dark surface |
| `--mint` | `#6fe3b4` | **The action colour** (primary buttons, active states) |
| indigo | `#4349b8` and tints `#a3a8f5 → #2a2f86` | Accent; the headline's 3D extrusion |
| Mastery | grey (not tested), grass green `#6cbf57` (understood), amber (shaky), berry `#b23a5b` (gap) | Never alarm red |

History: the scheme started forest-green + yellow (the house style), moved to **aubergine + mint + beige + indigo** at the user's choice, then **beige became the main colour** at the user's request.

### 12.2 Type

- Display: **Bricolage Grotesque** 800, tight tracking.
- Body: **Manrope**.
- Hindi: **Noto Sans Devanagari** in every stack, with more line height and no negative tracking.
- Readable-font option: **Atkinson Hyperlegible**.
- Fonts are self-hosted (no Google Fonts request).

### 12.3 Hand-made details

- Extruded, tilted headline that follows the pointer.
- Taped "print cards" for key results.
- Topographic contour lines in the background, with a dashed indigo trail.
- Scribble underline.

### 12.4 Motion

- One easing curve, animations under 300 ms for UI, only `transform` and `opacity` where possible.
- Buttons press to `scale(0.97)`.
- Hover effects only on devices with a real pointer.
- Everything respects **reduced motion** (system setting or the in-app toggle).
- The 3D map: slow spin that pauses under the pointer, fly-to, a ripple when a concept turns green.
- "How it works" objects: a pointer-driven turntable (from the MengTo "3D feature objects" skill), rendered only while moving, with a **Turn** button for keyboard and touch.

### 12.5 The "less AI" pass

From the Impeccable, unslop and Emil Kowalski design-engineering skills (read, not run):

- No small all-caps "eyebrow" labels anywhere.
- No greeting headline on the dashboard.
- Buttons are rounded rectangles (12 px), chips 8 px, not pills.
- Progress **bars** instead of rings.
- Quieter cards with hairline borders.
- No `transition-all`, no `hover:scale` on cards, no looping pulses.
- Sentence case everywhere.

Kept on purpose: the 800-weight extruded headline (it is the brand mark), and the dark map window (glowing colours need a dark ground).

### 12.6 Accessibility

- Skip link, visible focus rings, touch targets of at least 44 px.
- **Contrast checked automatically**: 0 failures on 7 pages at 320, 390 and 1280 px.
- **No sideways scrolling** on those 7 pages at those 3 widths.
- Native `<dialog>` for modals; the mobile concept sheet closes with Escape and moves focus to its heading.
- A full **list view** of the map for screen readers, and as the automatic fallback without WebGL.
- English / Hindi toggle (**incomplete**: see [section 18](#18-what-is-left-to-do)), readable font, text size, reduce motion.
- Voice input for Teach-Back.

---

## 13. Privacy, safety and honesty

- **Keys** only in `.env.local` (git-ignored) and Vercel environment variables. `.env.example` lists names only.
- **Row-level security** on every table; users only see their own rows.
- **Uploaded PDFs** sit in a private bucket readable only by their owner, and are never shared. Pilot copies include extracted text only, and the organiser must confirm they may share it.
- **Pilot participants** are anonymous guests (P1, P2…). The consent screen asks under-18s to tell a parent or guardian, says answers go to Gemini, and says whose notes the lessons use. "Don't type your name anywhere."
- **Answer keys** (Find the Flaw, pilot quizzes) never leave the server.
- **AI honesty:**
  - Lessons cite only pages that were actually given to the AI.
  - The diagnosis only claims a root cause from a confirmed gap.
  - The landing page makes no outcome claims.
  - Pilot results are never invented; the summary always states its limits.
- **Free-tier note:** Google may use free-tier content to improve its products, so the app tells students not to upload personal information.
- **The Gemini under-18 terms question** was raised and the user decided to leave it as is. Do not change it.

---

## 14. Testing and verification

### 14.1 Unit tests: 331 passing in 32 files

Added with the model fallback (16 Dec): `lib/ai/models.test.ts` (4: the default order is five models, settings override it, an empty setting turns it off; only the per-day quota error counts as "used up") and 5 in `lib/ai/callJSON.test.ts` (moves on when a model is used up, busy or failing; says "used up" only when every model is; skips a used-up model on later requests; the most useful problem wins; the used-up message is a 429). Five mutations, all caught.

Added with the map layout fix (16 Dec): `lib/graph/layout.test.ts` (18: levels by the longest prerequisite chain; long names planned as two lines; crowded maps in rows, sparse ones keep their tuned spacing; spacing never below a label's size; one level's concepts pushed apart without changing levels, and pulled to the middle; the camera fit leaves room for labels and the covered strip; crowded maps open as a list on phones). Five mutations, all caught.

Added with the Gemini format fix (16 Dec): `lib/ai/schema-fit.test.ts` (10: no limit reaches Gemini in any of the seven formats; the shape, choices and descriptions survive; limits are written into descriptions; over-long text is shortened at a word; over-long lists are cut except answer lists; fractional numbers are clamped but indexes are not; a too-big map passes after tidying) and 2 in `lib/ai/callJSON.test.ts` (the loose format is what gets sent; an over-long answer is shortened, not rejected). Seven mutations, all caught.

Added with the interaction details (16 Dec): `lib/motion.test.ts` (12: hold to confirm fires only after the full hold, letting go early cancels, key repeat doesn't restart or double it; the sliding highlight's leading edge; the magnetic pull's direction and limit; the build bar never looks finished before the map is ready). Each was mutation-checked.

Added with the rename (16 Dec): `lib/name.test.ts` (2: fails if any page, component, library file, database file or project config still says the old name, Rootmap).

Added after the second review: `lib/demo/try.test.ts` (6: no answer letter is right more than half the time in lesson checks, diagnosis or retest questions; shuffling keeps each right answer; the retest never repeats a diagnosis or lesson question and uses new numbers), `lib/checks.test.ts` (4: a "Not sure" right answer is right but not sure; no pass on a lucky guess), 4 more engine tests (two lucky guesses → uncertainty for every concept; wrong then a lucky guess → still a gap; right but "Not sure" → uncertainty; "no gap" only when all answers were sure), 4 `shuffleQuiz` tests in `lib/pilot.test.ts`, and the retest bank in `lib/demo/questions.test.ts` (33 more), and `components/map/labels.test.ts` (3: a concept's label HTML goes when the map drops the concept; the vitest config now also runs `components/**/*.test.ts`). The table below is from before those additions.


| File | Tests | Covers |
|---|---|---|
| `lib/demo/lessons.test.ts` | 34 | Every sample concept has a lesson; each check has exactly one right answer and a named misconception on every wrong one; checks never repeat diagnostic questions; no fake citations |
| `lib/demo/questions.test.ts` | 33 | Sample diagnostic questions are well formed |
| `lib/rootcause/engine.test.ts` | 11 | Digging down, follow-ups, slips keep digging, slip-only → weak spot, guess-only → uncertainty (all 16 concepts), confident mistakes, skipping known concepts, the 8-concept cap |
| `lib/pilot.test.ts` | 10 | Scoring, labels, weakest concept, **perfect score → no weak concept**, summary, CSV |
| `lib/image.test.ts` | 10 | Photo downscaling for X-ray |
| `lib/graph/unlock.test.ts` | 8 | Honest unlock counts, path, minutes |
| `lib/rootcause/mcq.test.ts` | 7 | Option shuffling, repeat misconceptions |
| `lib/planner.test.ts` | 7 | Days until, month grid, next exams |
| `lib/pdf/pages.test.ts` | 7 | Picking pages, valid citations |
| `lib/graph/dag.test.ts` | 7 | Loop breaking, depths |
| `lib/focus.test.ts` | 7 | Dashboard next move, mastery counts |
| `lib/flow.test.ts` | 7 | Next step after each activity, retest link |
| `lib/ai/callJSON.test.ts` | 7 | Cache, daily limit, retries, validation |
| `lib/retention.test.ts` | 6 | 1/3/7/14 ladder |
| `lib/rootcause/round.test.ts` | 5 | Retest rounds |
| `lib/pdf/chunk.test.ts` | 5 | 60-page / 120k-character caps |
| `lib/graph/chain.test.ts` | 5 | Hover chains, root cause under a concept |
| `lib/progress.test.ts`, `lib/mastery.test.ts`, `lib/i18n.test.ts` | 4 each | Subject progress, mastery transitions, language |
| `lib/teachback.test.ts`, `lib/safe-next.test.ts`, `lib/flaw.test.ts` | 3 each | Teach-Back verdicts, safe redirects, flaw grading |

### 14.2 Browser checks done (local dev server, sample data)

- Every `/dev/*` preview, `/`, `/try`, `/login`.
- Full `/try` cycle: diagnose → "Learn Fractions now" → lesson 2/2 → retest leads with a new question → "No gap found" → sign-up prompt.
- The three two-students replays (section 9.5).
- **WebGL switched off:** `/try` diagnosis runs; the concept list replaces the 3D map; no crash.
- Contrast and overflow audit: 7 pages × 3 widths, 0 failures.
- 3D map: hover chains, click to select, Now/After toggle turns Fractions green with a ripple, fit at 390 and 1440 wide.
- All seven "How it works" objects render and turn.
- Mobile concept sheet: focus and Escape.
- Exam dates no longer cause a hydration error.

### 14.3 Not verified yet (honest list)

- **Anything live:** sign-up, guest sign-in, saving, Gemini map generation from a real PDF, AI questions, lessons, Teach-Back, Find the Flaw, X-ray, reviews, memory, pilot join and results.
- The database migrations and the row-level security tests.
- A deployed build on Vercel.
- Real phones (only emulated widths so far).
- Screen-reader walkthrough.

---

## 15. Timeline and commit history

All on branch `build/backtrack`, oldest first:

| Commit | What |
|---|---|
| `b710d7c` | docs: ideas, design and plan |
| `52e6390` | scaffold with house design system and loading screen |
| `c42397b` | Supabase schema, RLS and auth with guest mode |
| `0d94f52` | docs: v3 plan (adaptive diagnosis, learning loop, retention, pilot) |
| `15555b0` | subjects, topics, planner calendar, to-dos and dashboard |
| `9de8869` | AI client, PDF ingestion and concept-map generation |
| `f5545de` | 3D concept map, node panel, list view, unlock view and recovery path |
| `800711c` | adaptive Root Cause with confidence, follow-ups, misconception memory and recovery path |
| `1f61fc2` | lesson, Teach-Back with speech, Find the Flaw and Mistake X-ray, wired into the learning flow |
| `594b423` | spaced retention checks, dashboard quick checks, settings with guest upgrade and demo reviews |
| `d5f2f5d` | pilot mode: anonymous consented participants, matched pre/post quizzes, honest results with CSV |
| `a2276f2` | landing page with live 3D hero, two-students example, connected loop and honest FAQ |
| `c970a7d` | memory page with forget controls |
| `6fc61e7` | fix: read cookies before env so production builds never prerender signed-in pages |
| `aa3d142` | README and Devpost draft; fix: pilots only from the organiser's own map |
| `61e951a` | fix: hide answers until the diagnosis ends, honest unlock counts, retest after Find the Flaw, cite only given pages |
| `f1a8d17` | design: aubergine/mint/beige/indigo palette, no-login diagnosis, next-move dashboard, mobile sheet, stepper, mastered moment, accessibility controls |
| `6e86e81` | design: beige as the main colour, interactive 3D, anti-AI cleanup |
| `7ebe4c7` | fix: honest diagnosis, no-WebGL fallback, mobile layouts, full /try cycle |

Test count over time: 4 → 41 → 88 → 94 → 103 → 109 → 149 → 154 → **197**.

---

## 16. The outside review and what we fixed

An outside reviewer scored the project at commit `6e86e81`, testing all 16 sample topics, seven screen widths and browsers without 3D graphics.

### 16.1 Their scores

| Criterion | Score |
|---|---|
| Innovation & Creativity | 18 / 20 |
| Impact & Relevance | 18 / 25 |
| Technical Execution | 18 / 25 |
| Design & UX | 11 / 15 |
| Presentation & Demo | 11 / 15 (estimate; no video yet) |
| **Total** | **76 / 100** |

| Screen | Rating | Their verdict |
|---|---|---|
| Landing page | 8.5 | Distinctive and memorable |
| Branding and colours | 9 | Keep the beige and mint |
| Dashboard | 8.5 | Clear priorities and hierarchy |
| 3D concept map | 6 | Impressive, poor readability |
| Diagnosis screen | 7 | Too much vertical space |
| Learning screens | 8 | Consistent and approachable |
| Subject management | 5.5 | Serious mobile layout problems |
| Planner | 7 | Needs responsive work |
| Settings | 8 | Sensible accessibility options |
| Mobile overall | 5.5 | Needs a dedicated pass |

Their path to 95+: P0 fix diagnostic accuracy, no-WebGL, mobile from 320 px. P1 readable dominant map, a full no-registration cycle, a genuine pilot, live end-to-end verification. P2 polish, accessibility, translation, empty states. Their estimates: critical bugs fixed 85–88; fully polished and verified 90–93; strong pilot and exceptional demo 94–97.

### 16.2 What we did about each point (commit `7ebe4c7`)

| Their finding | Status | What changed |
|---|---|---|
| 🔴 Uncertainty reported as a confirmed root cause (16/16 topics) | **Fixed** | Three honest outcomes: confirmed gap / likely weak spot / uncertainty. Tested for all 16 concepts. |
| 🔴 Two-students demo inconsistent (3/8 never checked fractions) | **Fixed** | A slip now checks underneath; 3/8 + fraction errors → Fractions. |
| 🔴 Public demo crashes without WebGL | **Fixed** | WebGL check, list fallback, error boundary; the diagnosis page no longer starts 3D on phones. |
| 🔴 Subject page 427 px wide at 320–414 px | **Fixed** | Grids can't grow past the screen (one base CSS rule); header rebuilt. Dashboard heading also fixed. |
| 3D map small and hard to read | **Improved** | Lays out along the frame's long side, frames itself properly, measures before drawing. |
| Floating card covers concepts on mobile | **Fixed** | Card sits below the map on phones. |
| Perfect pilot pre-test still assigns a weak concept | **Fixed** | No weak concept; the student picks the topic. |
| Retests reuse cached questions | **Fixed** | Diagnostic rounds. |
| Save failures go unnoticed | **Fixed** | Server writes now check errors; a retry notice appears. |
| Public demo ends before the lesson and retest | **Fixed** | `/try` runs the whole cycle. |
| Pilot copies the whole subject's notes without clear disclosure | **Fixed** | Organiser confirms permission (checked on the server); participants are told. |
| Hindi translation incomplete | **Open** | |
| Planner responsive improvements | **Partly**: no overflow at 320/390, but not redesigned | |
| Diagnosis screen has too much vertical space | **Open** | |
| Devpost draft has pilot placeholders | **Open, on purpose**: needs real results | |
| Live AI, saving, refresh and retest end to end | **Open**: needs keys | |
| A genuine pilot with published results | **Open**: needs real students | |

We have **not** re-scored ourselves. A fresh review after the live check would be the honest way to know the new number.

### 16.3 The second review (84 / 100) and what we fixed

The same reviewer re-scored after `7ebe4c7`: Innovation 18/20, Impact 20/25, Technical 21/25, Design 13/15, Presentation 12/15 (provisional: no video, live paths unverified). Screen ratings went up across the board (diagnosis 8.5, subjects 8.5, planner 8.5, mobile 8.5); the 3D map (7) was still the weakest visual. Their path: diagnosis and demo fixes 88–90; verified live functionality 90–93; a genuine pilot and an exceptional presentation 94–97.

| Their finding | Status | What changed |
|---|---|---|
| 🔴 Every sample lesson answer is A (32/32 by always picking A) | **Fixed** | `/try` lessons shuffle their check options (`sampleLesson`); a test checks that no letter is right more than half the time in lessons, diagnosis or retest. Pilot quizzes drafted by the AI are now spread evenly over A–D too (`shuffleQuiz`), so participants can't spot a pattern. The live diagnosis, lesson and review routes already shuffled. |
| 🔴 The public retest repeats questions | **Fixed** | A separate hand-written retest bank (`lib/demo/retest.ts`): two new questions per concept, new numbers and wording, tested never to repeat a diagnosis or lesson question. |
| 🟠 Two correct guesses still give a confirmed root cause | **Fixed** | Guessed right twice is uncertainty, never a gap. Wrong then a lucky guess is still a gap. |
| 🟠 Right with "Not sure" is called confident | **Fixed** | Right but "Not sure" is shaky (uncertainty); "correctly and confidently" only when every answer was "Sure"; the end review marks "(not sure)"; lesson checks say "N of M right" plus how many weren't sure. |
| 🟠 Mobile diagnosis needs too much scrolling | **Fixed** | The `/try` welcome collapses to a slim header once a topic is picked; the whole question, the confidence tap and the button fit on a 375 × 812 screen. |
| 3D map labels too small | **Fixed** | HTML labels at a fixed readable size, clear of the glow; concepts pinned near one plane so the map fills its frame; overlapping labels give way to more important ones; the map re-frames itself while it settles. The landing hero had stopped turning (its effect ran before the map existed): fixed, and it now sways instead of spinning, framed above its taped card. Found while checking: the map rebuilt every concept on every hover or answer (a new callback each render), which wiped the dimming, so **highlighted paths never showed**; concepts are now built once and repainted in place, so the hero, the Now/After view and the end of a diagnosis show their lit path with the rest dimmed. Fly-to now comes in head-on (from the side, a flat map collapsed into a line), stands back further in narrow frames, never dims the picked concept, and the diagnosis steps back to the whole lit path when it ends. |
| 🟠 Educational impact unproven | **Open**: needs the real pilot | |

Checked: 252 tests, type-check, lint and production build pass; contrast and overflow audit 0 failures on 7 pages at 320/390/1280; no-WebGL `/try` shows the list; the full `/try` cycle replayed in the browser (right + "Not sure" → "No gap found, but you weren't sure"; lesson options shuffled; retest asks a new question).

### 16.4 The third and fourth reviews: claims the answers must support

Both later reviews tried to make the demo claim more than the student had shown. Every finding below was reproduced, given a failing test first, then fixed.

| Their finding | Status | What changed |
|---|---|---|
| 🔴 0/2 lesson checks, then one right retest answer gave "No gap found" | **Fixed** | When the checks fail, the retest asks a new question on that concept before the target (`checkFirst` in the engine). The end screen is now a **journey card** (`lib/journey.ts`, `components/try/JourneyCard.tsx`): Before, Practised, After, each line built only from that student's answers, and the latest evidence on a concept wins. |
| 🔴 Same, when the lesson covered the target itself ("You found the gap and fixed it" after 0/2) | **Fixed** | After failed checks on the target itself, the retest needs **two** right, sure answers on it (`confirm` in the engine). The journey card refuses "fixed" on one right answer whatever the flow. |
| 🔴 The retest found a deeper gap (fractions under slope) but the card said "learn slope again" | **Fixed** | A gap the retest finds further down now comes first: "This time the questions found another gap, under slope: fractions", with "Now learn Fractions". |
| 🟠 Demo had no way to show improvement | **Fixed** | The journey card ("You found and fixed a hidden gap" only when supported). A second round on the demo's reused questions is never called a confirmed fix. |
| 🟠 After view showed a gap as "Not tested" while its panel said "Gap" | **Fixed** | The After preview only turns the root green (`afterFixing`); the panel shows the same view and says when it's the preview. |
| 🟠 Dimmed concept buttons and map labels at about 2.2:1 contrast | **Fixed** | Muted colours instead of fading (list 6.6:1, map labels 5.7:1); labels hidden to avoid overlap are hidden from screen readers too. Same fix in X-ray, pilot and upload steps. Our own audit had skipped faded text; it now counts opacity and caught the old style (2.41:1). |
| 🟠 The slope example was hard to try | **Fixed** | "Try this exact problem" under the two students opens `/try?topic=slope` straight on that question. |
| 🟠 "Fractions is nearly there" | **Fixed** | Plain second person ("You're nearly there with fractions"); no sentence hangs a verb on a concept name, so plural names read right. |
| 🔴 Live AI path, deployment, pilot, video, Devpost, remote | **Open**: needs the user's keys and accounts | See P0. |

Checked: 278 tests (mutation-checked: each new rule's test fails when the rule is removed), type-check, lint and production build pass; contrast and overflow audit 0 failures on 11 pages at 320 and 1280, including the dimmed map labels and the list view; both reviewer scenarios replayed in the browser from the landing page's new button.

### 16.5 Interaction details from two design reels (16 Dec), and the first live run

The user shared two reels (10 "high-craft transitions" and 9 UX tips; the 10th tip is held back for commenters) and asked for them before the Gemini fix. What fits Backtrack was applied, following Emil Kowalski's motion rules (ease-out curves, short durations, interruptible transitions, nothing animates when motion is reduced):

| Idea | Where | How |
|---|---|---|
| Hold to confirm | "Forget everything" (memory), "Delete subject" | `HoldButton`: a 1.5 s fill; letting go drains it back; Space or Enter can hold too. Replaces the browser's `confirm()` box. |
| Button to progress | "Build my concept map" | The button becomes the progress bar (steps every 4.5 s, the last one creeping to 92%), then turns back into the button on an error. Replaces the dark step list. |
| Toggle squash | Settings: easier-to-read font, reduce motion | Real switches (`role="switch"`); the knob stretches as it slides, only after a real change. |
| Tab glide | Map: Now/After and 3D/List; planner dialog tabs | `Segmented`: the edge facing the move leads (200 ms), the other follows (340 ms). |
| Origin-aware menu | Subject options menu | Grows from its top-right corner. |
| Icon crossfade with blur | Topic and to-do checks, Teach-Back microphone, "Copy summary" | Icons swap with scale and blur instead of a hard swap. |
| Pulse to confirm | Marking a topic or to-do done | One soft ring. |
| Mask reveal | Diagnosis results, the `/try` journey card | Wipes in from the top. |
| Stage the focus | Every dialog | The backdrop fades in (it already dimmed and blurred). |
| Magnetic button | "Try a live diagnosis" on the landing page | Leans up to 6 px towards a mouse; touch and reduced motion get none. |
| Fitts's law | All small buttons | Every button is now at least 44 px; the planner's month arrows no longer shrink on a 320 px phone. |
| Less animation when used often | Map fly-to on each concept click | 1000 ms → 700 ms. The intro already shows once per session. |
| Doherty threshold | Topics, to-dos | Already optimistic (`useOptimistic`); no change needed. |

Not applied: search expand (no icon-only search), velocity tilt and rubber band (nothing draggable; browsers already do overscroll), liquid heart (no like button), skeleton handoff (pages render complete on the server), expand-the-same-element across pages (needs Next's experimental view transitions this close to the deadline).

**First live run (same day).** With the user's keys: guest sign-in, email sign-up, subjects and PDF upload work against the real database. Building a map fails with a 502: Google answers `INVALID_ARGUMENT` "The specified schema produces a constraint that has too many states for serving", reproduced outside the app with a two-sentence note. The cause is the length and count limits in `MapSchema` (and the other AI schemas) being sent as Gemini's `responseJsonSchema`. **Fixed with the user's OK, same day** (they chose "Gemini fix first"). `lib/ai/schema-fit.ts`: `forGemini()` sends the same fields, types, required lists, choices and descriptions without any length, count or range limit (zod's ±2^53 range on every whole number included) and writes each real limit into the description in words; `fitToSchema()` then shortens over-long text at a word, cuts over-long lists except answer lists (`options`, `steps`, `lines`), and clamps fractional numbers (link strength) but never whole numbers (answer indexes stay wrong and fail the check). The strict zod check still runs on every answer. Model, prompts, temperature and key handling are unchanged.

Checked against Google: the map, lesson, Find the Flaw and pilot quiz formats were accepted and their answers pass the full check; diagnosis, Teach-Back and X-ray got 503 "high demand" instead (no refusals). In the app, the user's 60-page embedded systems PDF built "ARM Cortex-M3 Embedded Systems Design" with 29 concepts, but `POST /api/ai/map` took **3.4 minutes**: the model is overloaded, and on Vercel the route would stop at 60 s. Next decision for the user: try a less busy model through `GEMINI_MODEL`, raise the time limit, or both.

### 16.6 The map on real notes, and model timings (16 Dec)

The user's 29-concept map (9 levels, up to 5 concepts on a level, names 26 characters on average) looked off-centre, cut off at the edges and messy. Causes, measured in the browser: at about 641×560 the levels ran left to right, so 9 levels sat about 70 px apart while each label needs about 170 px and half the labels hid; the camera fit allowed about 30 world units for labels, so names at the edges were cut off; resizing the frame after the map had been touched kept the old view; and from 1024 to 1279 px the side panel squeezed the map to 345 px.

Fix: `lib/graph/layout.ts` (tested first). Crowded maps (4 or more concepts on a level) run in rows, each level's labels a label-width apart, levels pulled to the middle and a softer, short-range push. Sparse maps such as the calculus demo keep their tuned spacing. Labels wrap onto two lines instead of being cut. The fit uses the real label sizes and keeps a corner note clear ("↓ Foundations at the bottom" or "← Foundations on the left"). A frame resize re-frames the map. The concept panel is a sheet below 1280 px, and crowded maps open as the list on phones.

Measured on the user's map: 1280 px centred, nothing cut off, 17 of 29 labels (before: 15, with names cut off); 1536 px 27 of 29; 1060 px the map is 701 px wide (was 345) with 18 labels; phones get the list. Calculus demo: 13 of 16 labels and nothing cut off (before: 15 of 16, one cut off). Landing hero checked.

Model timings on the user's notes (one run each; Google reported high demand throughout):

| Model | Map | One question pair |
|---|---|---|
| `gemini-3.8-flash` (current) | 193 s, 30 concepts | 27 s, both usable |
| `gemini-3.7-flash` | 161 s, 29 concepts | 16 s, both usable |
| `gemini-3.6-flash` | 40 s, 31 concepts | 68 s, both usable |
| `gemini-3.5-flash` | 50 s, 34 concepts | 503 busy |
| `gemini-3.5-flash-lite` | 503 busy | 503 busy |
| `gemini-flash-latest`, `gemini-2.5-flash` | not available to the key (404) | |

The model choice stays with the user (Gemini rule).

### 16.7 The free Gemini quota, and falling back across models (16 Dec)

The user's free key allows **20 requests a day per model** (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`, limit 20). Testing on 16 Dec (probes, timings, comparisons) used up `gemini-3.8-flash` and `gemini-3.7-flash` until midnight Pacific (about 1:30 PM IST on 17 Dec). The user's Google AI Pro trial doesn't raise API limits (it applies to the AI Studio website only); the API's paid tier needs linked billing and at least $5 prepaid, which is the user's call. A quality comparison on the user's notes found no difference between 3.8 and 3.7 where both answered (both made the same slip: saying plain `ADD` sets the flags on ARM).

With the user's OK ("add 3.8, 3.7, 3.6 and so on to get around 100 requests a day"), every AI call now tries `GEMINI_MODEL` (3.8-flash) and then `GEMINI_FALLBACK_MODELS` (default 3.7-flash, 3.6-flash, 3.5-flash, 3.5-flash-lite): five models, about 100 free requests a day. A model that is out of its daily quota, busy or failing passes the request to the next one at once; a used-up model is skipped for an hour; if any model was only busy, the list is tried once more after 2.5 s. Students now see "Today's free AI allowance is used up" instead of "busy" when every model has run out. Prompts, temperature and formats are unchanged. Logic in `lib/ai/models.ts` and `callJSON` (`lib/ai/client.ts`).

Checked: 3.5-flash answers the question format (both questions usable); 3.6-flash did earlier; 3.5-flash-lite and 3.1-flash-lite were busy, so they're unconfirmed; 3-flash-preview isn't available to the key. In the app, with 3.8 and 3.7 used up, a diagnosis request fell back and returned correct questions on "Condition Codes and the S Suffix", but took **113 s**. The routes stop at 60 s on Vercel (`maxDuration = 60`), so that limit must be raised for deployment.

---

## 17. Rubric self-assessment

This is a plan for where marks come from, not a prediction.

### Innovation & Creativity (20)

- **Evidence:** diagnoses *which* topic to study rather than explaining the one asked about; misconception-tagged options graded locally; confidence-aware results that separate a gap, a slip and uncertainty; a map built from your own notes; planted-mistake challenges from your own misconceptions.
- **To protect it:** in the video, show the moment where two students who got the same question wrong get **different** root causes.

### Impact & Relevance (25)

- **Evidence:** every subject has prerequisite chains; works from any notes; spaced checks; memory; pilot mode built in.
- **Biggest lever left:** **a real pilot with 5 students** and honest numbers. Without it, impact is a claim.

### Technical Execution (25)

- **Evidence:** a real pipeline (PDF → concept graph → loop removal → adaptive engine → learning loop → retention), structured output with validation, caching, rate limits, server-only answer keys, row-level security, 197 tests, graceful fallbacks.
- **Biggest lever left:** **the live end-to-end check and a deployed link that works.** A broken live link costs more than a missing feature.

### Design & UX (15)

- **Evidence:** a distinctive beige notebook look, an interactive 3D hero, a next-move dashboard, a journey stepper, mobile sheets, accessibility controls, contrast and overflow audited.
- **Levers left:** finish Hindi, tighten the diagnosis screen, a real-phone check, planner on mobile.

### Presentation & Demo (15)

- **Evidence:** a clear story (two students), a no-account demo, README, Devpost draft.
- **Levers left:** the 3-minute video, real pilot numbers in the write-up, live links.

---

## 18. What is left to do

Ordered by what moves the score most. **Owner:** "You" = the user (needs accounts, keys, people or a camera); "Agent" = can be done in code.

### P0: must happen before submitting

| # | Task | Owner | Notes |
|---|---|---|---|
| 1 | **Create the free Supabase project**; turn on anonymous sign-ins; turn off email confirmation | You | Authentication → Sign In / Providers |
| 2 | **Get a free Gemini API key** at aistudio.google.com | You | No card needed |
| 3 | **Create `.env.local`** from `.env.example` with the Supabase URL, anon key, service role key, session-pooler DB URL and Gemini key | You | **Never paste keys in chat; never commit `.env.local`** |
| 4 | Apply migrations and run the security tests | Agent (once keys exist) | `node scripts/db-apply.mjs supabase/migrations/0001_init.sql supabase/migrations/0002_v3.sql`, then `node scripts/db-apply.mjs supabase/tests/rls.sql` |
| 5 | **Live end-to-end run**: guest sign-in → subject → upload a real PDF → build map → Root Cause → lesson → Teach-Back → Find the Flaw → retest → reviews → memory → refresh and check everything saved | Agent + You | Fix whatever breaks. This is the biggest Technical Execution risk. |
| 6 | Try Mistake X-ray with 2–3 real photos of wrong working | You (photos) + Agent | |
| 7 | **Public GitHub repo**: create it, add it as the remote, push `build/backtrack` (or merge to `main` first) | You (account) + Agent | Check nothing secret is in the history first |
| 8 | **Deploy to Vercel** with the environment variables set there | You (account) + Agent | Then re-run the live check on the deployed URL |
| 9 | **Ryze Submission ID** from ryzeapp.org/hackathon | You | Without it the project may not be judged |
| 10 | **Demo video, 3 minutes or less**, on YouTube or Vimeo | You | Plan in [section 19](#19-demo-video-plan) |
| 11 | **Fill in the Devpost form** from `docs/DEVPOST.md`; tick the **Best AI in Education** opt-in | You | |

### P1: strongly recommended

| # | Task | Owner | Notes |
|---|---|---|---|
| 12 | **Run the pilot with 5 students** (consent, anonymous, about 25 minutes each) | You | Create the pilot from a real map; share the code |
| 13 | Paste the **real** pilot summary into the Devpost draft, including runs that didn't improve, with the stated limits | You | **Never invent or edit numbers** |
| 14 | Fill the remaining `TODO`s in `docs/DEVPOST.md` (Accomplishments, What we learned) | You + Agent | Update the test count to 197 and the description of the diagnosis outcomes |
| 15 | Finish the **Hindi** translation of the interface | Agent | 73 `t(en, hi)` calls exist; many screens are English-only |
| 16 | ~~Tighten the **diagnosis screen**~~ | Agent | Done for `/try` on phones (section 16.3) |
| 17 | **Planner on mobile**: a week view or a list on small screens | Agent | |
| 18 | Check on a **real phone** (Android Chrome) and with a screen reader | You + Agent | |
| 19 | A **fresh outside review** after the live check | You | |

### P2: polish if there is time

| # | Task | Owner |
|---|---|---|
| 20 | Empty states and error states on every screen, checked live | Agent |
| 21 | Animation polish; the 3D map's vertical spread on wide screens | Agent |
| 22 | Update the README (beige design, honest outcomes, `/try` full cycle, test count) | Agent |
| 23 | Merge `build/backtrack` into `main` | You decide |

### Not planned before the deadline

Sharing study stacks, teacher triage, "plan my revision", Google sign-in, more languages.

---

## 19. Demo video plan

**Length:** 3:00 or less. **Story:** two students, same question, different root causes.

| Time | On screen | Voice-over (plain) |
|---|---|---|
| 0:00–0:20 | The slope question; Student A writes 4/3, Student B writes 3/8 | "Same question, same zero mark. Different reasons." |
| 0:20–0:35 | Landing page; click a concept on the 3D map | "Backtrack finds the gap behind the gap." |
| 0:35–1:05 | Upload real notes → the map builds | "It reads your own notes and maps what you need to know first." |
| 1:05–1:45 | Root Cause live: confidence taps, digging down, "Your root cause is Fractions", unlocks 6 | "It only digs where you're shaky, and it's honest about what it can prove." |
| 1:45–2:20 | Lesson (with page citations) → Teach-Back by voice → Find the Flaw → green | "Then it teaches the missing piece and checks you can explain it." |
| 2:20–2:35 | Quick checks; memory page | "It comes back at 1, 3, 7 and 14 days, and remembers your mix-ups." |
| 2:35–2:50 | Pilot results (real numbers only) | "We tested it with N students. Here's what happened, including where it didn't help." |
| 2:50–3:00 | `/try` link, stack | "Try it yourself without signing up." |

Tips: type the topic live so judges see it isn't hard-coded; show one fallback (the list view); keep text large; say how Claude Code was used.

---

## 20. Submission checklist

- [ ] Ryze Submission ID: `RYZE-______`
- [ ] Public GitHub repo link
- [ ] Live demo link (Vercel), checked in a private browser window
- [ ] `/try` works on the live link without signing in
- [ ] Demo video ≤ 3:00, public or unlisted on YouTube/Vimeo
- [ ] Devpost description: problem, who it helps, how it works
- [ ] Tools and AI listed: Google Gemini (in the product); Claude Code (coding assistant, used under direction)
- [ ] Pilot results pasted **exactly**, with limits stated (or the section clearly says the pilot hasn't run)
- [ ] **Best AI in Education** opt-in ticked
- [ ] No keys in the repo (search the history)
- [ ] Submitted before **Fri 18 Dec, 1:15 PM IST** (aim for noon)

---

## 21. Risks and how to handle them

| Risk | Likelihood | Impact | Handling |
|---|---|---|---|
| Live paths break once real Supabase/Gemini are connected | Medium | Very high | Do the live run first (P0 #5); the `/try` demo works without them as a safety net |
| Gemini free quota runs out during judging | Medium | High | Caching, per-user limits (50/150), the no-AI `/try` demo, friendly "busy" message |
| Gemini model name unavailable | Low–medium | High | `GEMINI_MODEL` env var can change it without code (the user said not to touch Gemini code, but the env value is a deployment setting: **ask the user first**) |
| Judge's browser has no WebGL | Low | Medium | List fallback, now tested |
| Not enough pilot participants | Medium | Medium | Report honestly whatever happens; never invent |
| Video runs long | Medium | Medium | Script in section 19; record in parts |
| Deploy-only bugs (env vars, cookies, prerendering) | Medium | High | `next build` passes locally; check the deployed URL in a private window |
| Last-minute submission problems | Medium | Very high | Aim for noon IST Friday, not 1:15 PM |

---

## 22. Every decision we made (rulings log)

Each line: what was decided, why, and what it costs if wrong. Source: `.superpowers/sdd/2026-12-15-backtrack/progress.md`.

**Build approach**
- Built inline (no separate agent per task) with one review at the end: the user chose it. Cost: fewer per-task checks.
- Hand-rolled UI primitives (`.btn`, `.field`, `.card`, native `<dialog>`) instead of shadcn: fewer dependencies, house style asks for native dialogs. Cost: some extra markup.
- `proxy.ts` instead of `middleware.ts`: Next 16 renamed it.
- Turned off Cache Components / partial prefetching: the app is per-user dynamic. Cost: slightly slower navigation.
- Profile rows created by a database trigger: covers guest, email and future sign-in paths.
- `@tweenjs/tween.js@25` added directly: an older hoisted copy crashed the graph camera.

**Data and security**
- `flaw_rounds` readable only by the server: planted answers never reach the browser.
- The AI usage counter can only be bumped by the server: students could otherwise reset their own limit.
- Pilots only from the organiser's own map (ownership checked).
- Pilot quizzes scored on the server; the browser only gets prompts and options.
- Pilot copies include extracted note text, never files; **now the organiser must confirm permission**.
- Pilot stage machine on the server: a refresh or a second tab can't skip a step.

**Learning engine**
- Diagnosis questions are multiple choice with misconception-tagged options, graded locally: free, instant, objective. Cost: less open-ended than written answers (Teach-Back covers free text).
- Diagnosis state is serializable.
- Find the Flaw grades the picks only (no AI-graded written explanation): one AI call per round. Cost: students aren't asked to explain why.
- A lesson moves a concept to shaky at most; green needs Teach-Back or Find the Flaw.
- Review questions reuse the diagnostic prompt.
- Amber prerequisites count as "in place" for unlocks; untested ones block. Cost: unlock counts slightly high when a prerequisite is shaky.
- In the map's "After" view, gaps unlocked by the root show as "ready to learn".
- Dashboard next move: the most foundational gap (ties: most unlocks), then shaky, then diagnose from the most advanced untested concept.
- **A slip (wrong then right) now checks the prerequisites.** Cost: one or two more questions per slip.
- **Only a confirmed gap is called a root cause**; slips and guesses are reported as such.
- Retest rounds counted in the browser, not the database: no migration needed. Cost: a new device may repeat questions within 3 days.
- The map is built from all of a subject's materials, one map per subject. Cost: can't map a single file in a multi-file subject.

**Design**
- Gap colour is berry `#b23a5b`, not terracotta or alarm red.
- Understood is grass green so it never reads as the mint button.
- Aubergine/indigo kept despite the taste skill forbidding violet: the user chose it. Later beige became the main colour at the user's request.
- The extruded 800-weight headline kept: it's the brand mark.
- The 3D map stays a dark window on the beige page.
- The 3D UI skill's card tilt skipped: the taste skill forbids tilt.
- The landing hero uses the real map component with sample data instead of a sticker scene: shows the actual product.
- The 3D map fits itself on two timers (400 ms, 1.9 s) because the graph library's "layout finished" event never fired. "Show the whole map" refits.

**Honesty**
- The landing page makes no outcome claims; the pilot section describes the method only.
- The pilot summary always states its limits.
- **Gemini settings, prompts and models untouched**, by the user's explicit decision.

---

## 23. Known limits and cut features

- **Not live yet.** See section 14.3.
- **Hindi is partial.**
- **Sharing study stacks:** cut for time (tables exist, no UI).
- **Exit-Ticket Triage (teacher mode):** cut in v3.
- **"Plan my revision" AI:** cut in v3.
- **Scanned PDFs:** not supported (text-only extraction).
- **Map granularity:** one map per subject, from all its materials.
- **Retest rounds** live in the browser.
- **Find the Flaw** doesn't ask students to explain why a line is wrong.
- **Pilot design:** small sample, no control group, post-quiz immediately after the session. Always stated.
- **The `/try` retest** has its own bank of 32 questions, so one retest per topic is all new. A second "Try again" on the same topic would see them again (the full app writes fresh questions every round).
- The `plum` token name is historical; it now means near-black ink.

---
---

# Part 2: handoff

<a id="part-2-handoff"></a>

## H1. Read this first

You are picking up **Backtrack**, a Ryze Hacks 2026 entry (AI in Education). The code is feature-complete for the agreed scope and checked with sample data. **The main job now is the live connection, deployment, the pilot, the video and the submission**, before **Fri 18 Dec 2026, 1:15 PM IST**.

Read, in this order:

1. This file, Part 1, sections 1, 7, 9, 14.3 and 18.
2. `AGENTS.md`: this is **Next.js 16**, which differs from older versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code.
3. `.superpowers/sdd/2026-12-15-backtrack/progress.md`: the running ledger of every task and ruling. **Append to it** when you finish work or make a decision.
4. `docs/superpowers/specs/2026-12-15-backtrack-design.md` (the design, with the v3 section that overrides earlier parts) and `docs/superpowers/plans/2026-12-15-backtrack.md` (the build plan).

## H2. Rules that must not be broken

1. **No keys in chat or git.** Keys go only in `.env.local` (and Vercel env vars). If anyone pastes a key into chat, tell them to rotate it.
2. **Do not change anything Gemini-related**: model, prompts, settings, terms handling. The user said: "don touch geminis anythiing". If a Gemini change seems necessary, **ask first**.
3. **Never invent pilot results** or any outcome numbers. Placeholders stay until real data exists.
4. **No real student names** anywhere. Pilot participants are P1, P2…
5. **Never publish or share uploaded PDFs.** Pilot copies are text only, with the organiser's confirmation.
6. **Disclose AI coding tools honestly** (Claude Code) in the README and Devpost.
7. **Beige is the main colour.** The dark surface is the 3D map only. Mint is the action colour; indigo the accent. No purple as a main colour.
8. **Keep the "less AI" rules:** no all-caps eyebrow labels, no greeting headline, no pill buttons, no progress rings, no `transition-all`, no `hover:scale` on cards.
9. **Honest diagnosis:** only a confirmed gap is called a "root cause".
10. **Never commit to `main`** without the user saying so; work on `build/backtrack`. Don't push until the user has created the remote and agreed.
11. **Test first** for any logic change (write the failing test, watch it fail, then fix). Run the whole suite before claiming done.
12. **Don't delete the user's data or force-push.**

## H3. Current state in one screen

| Thing | State |
|---|---|
| Branch / last commit | `build/backtrack` / the rename to Backtrack, after the review fixes in `45de17c` (not pushed: no remote yet) |
| Remote | **None yet** |
| Tests | 331 / 331 passing |
| Type-check, lint | Clean |
| Production build | Passes |
| Database | **Applied** 16 Dec 2026 to the Supabase project (Singapore): 16 tables, all with row-level security; private `materials` bucket; `rls.sql` 12/12 PASS, no test users left behind |
| `.env.local` | Created blank from `.env.example` on 16 Dec (git ignores it); **the user is filling in the keys** (H4.1) |
| Deployed | **No** |
| Pilot | Built, **not run** |
| Video | **Not recorded** |
| Devpost | Draft at `docs/DEVPOST.md` with `TODO`s |
| Dev server | `npm run dev` on http://localhost:3000 (`.claude/launch.json` may exist for the preview tool) |

## H4. Set up and run

### H4.1 First time

```powershell
npm install
```

Then the user does the accounts (never paste values into chat):

1. **Supabase** (free): new project. **Authentication → Sign In / Providers**: turn **on** Anonymous sign-ins, turn **off** Confirm email.
2. **Gemini** (free): aistudio.google.com → Get API key.
3. Copy `.env.example` to `.env.local` and fill in:

   | Variable | Where it comes from |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page |
   | `SUPABASE_SERVICE_ROLE_KEY` | Same page (**secret**, server only) |
   | `SUPABASE_DB_URL` | Project settings → Database → Connection string, **Session pooler** |
   | `GEMINI_API_KEY` | AI Studio |
   | `GEMINI_MODEL` | Optional; defaults to `gemini-3.8-flash` |
   | `AI_DAILY_LIMIT_GUEST` / `AI_DAILY_LIMIT_USER` | Optional; default 50 / 150 |

4. Create the database and check its security:

```powershell
node scripts/db-apply.mjs supabase/migrations/0001_init.sql supabase/migrations/0002_v3.sql
```

```powershell
node scripts/db-apply.mjs supabase/tests/rls.sql
```

### H4.2 Every day

```powershell
npm run dev
```

Open http://localhost:3000. Without `.env.local`, the public pages (`/`, `/try`) and the `/dev/*` previews work; anything under `/app` fails with "Supabase is not configured".

### H4.3 Deploy (Vercel)

1. Push the repo to GitHub (public).
2. Import it in Vercel; add the same environment variables (Production and Preview).
3. Deploy; open the URL in a private window; walk through `/try` and a guest session.

## H5. Where everything lives

| If you need to change… | Look in |
|---|---|
| Diagnosis rules | `lib/rootcause/engine.ts` (+ `engine.test.ts`) |
| Diagnosis screen | `components/learn/RootCauseRunner.tsx` |
| Retest rounds | `lib/rootcause/round.ts` |
| Unlocks, path, minutes | `lib/graph/unlock.ts` |
| What "next step" follows each activity | `lib/flow.ts` |
| Dashboard next move | `lib/focus.ts`, `components/dashboard/NextMoveHero.tsx` |
| Retention ladder | `lib/retention.ts` |
| Pilot logic | `lib/pilot.ts`, `lib/db/pilot.ts`, `app/pilot/[code]/actions.ts`, `components/pilot/*` |
| Saving progress | `app/app/map/[id]/learn-actions.ts`, `app/app/map/actions.ts` (`setMastery`), `app/app/review/actions.ts`, `lib/db/memories.ts` |
| Save-failed notice | `components/learn/SaveNotice.tsx` |
| AI plumbing (**don't change Gemini specifics**) | `lib/ai/client.ts`, `lib/ai/live.ts`, `lib/ai/schemas.ts`, `lib/ai/prompts/*`, `app/api/ai/*` |
| 3D map | `components/map/Map3D.tsx` (WebGL check, fallback, error guard), `components/map/Map3DInner.tsx` (the graph, fit, hover, ripple) |
| Map page | `components/map/MapView.tsx`, `NodePanel.tsx`, `MapList.tsx`, `Legend.tsx` |
| Landing | `app/page.tsx`, `components/landing/*` |
| Public demo | `app/try/page.tsx`, `components/try/TryDiagnosis.tsx`, `lib/demo/*` |
| Colours, buttons, cards, base rules | `app/globals.css` |
| App frame and nav | `components/shell/AppShell.tsx` |
| Translations | `lib/i18n.ts`, `components/providers/LangProvider.tsx` (`t(en, hi)`) |
| Accessibility settings | `components/settings/AccessibilityPanel.tsx`; pre-paint script in `app/layout.tsx` |
| Database | `supabase/migrations/*.sql`, `supabase/tests/rls.sql`, `scripts/db-apply.mjs` |
| Request guard | `proxy.ts` |

## H6. How to make common changes

- **Add a translated string:** use `t("English", "हिन्दी")` from `useLang()` in client components. Keep Hindi without negative letter-spacing.
- **Add a screen preview:** copy a `app/dev/*/page.tsx`; keep the `notFound()` (server) or `return null` (client) guard for production.
- **Add a save:** server actions must **throw** on a database error (check `{ error }`); in the client, wrap with `save(() => action(...))` from `useSave()` and render `<SaveNotice retry={retry} />`.
- **Add a learning step to the loop:** add it in `lib/flow.ts` (test first), then use `NextStepBar`.
- **Add sample demo content:** questions in `lib/demo/questions.ts`, lessons in `lib/demo/lessons.ts`; the tests check every wrong option has a misconception and that lessons don't repeat diagnostic questions.
- **Change colours:** tokens at the top of `app/globals.css`; then run the contrast audit (H9).

## H7. Gotchas that already cost time

1. **Next 16:** `proxy.ts`, async `params` / `searchParams`, server actions. Read the bundled docs. An inline `<script>` in the layout warns; use `next/script` with `strategy="beforeInteractive"` (already done for the pre-paint script).
2. **Tailwind 4 layers:** house CSS lives in `@layer base` / `@layer components` so utilities win. A class in `globals.css` outside a layer will beat utilities and cause odd bugs (that's what once made the X-ray card unreadable).
3. **`.grid` base rule:** `app/globals.css` gives every `.grid` without explicit columns `grid-template-columns: minmax(0, 1fr)`. This stops long words, file names or canvases from widening the page on phones. `grid-cols-*` utilities still override it. Don't remove it.
4. **Hydration and dates:** never format dates with the default locale during server rendering. Use `formatDay()` (fixed `en-GB`) for dates and `<LocalDay iso=…/>` for timestamps (renders in the browser, in the student's time zone).
5. **Browser-only values:** use `useSyncExternalStore` with a server snapshot (pattern used for WebGL, media queries, countdowns, language). The React compiler lint forbids `setState` inside effects.
6. **3D map:**
   - `react-force-graph-3d`'s `onEngineStop` does not fire reliably here, so fitting uses timers in `Map3DInner.tsx`.
   - The library's own `zoomToFit` leaves tall maps tiny; use the custom `fitView()`.
   - The component measures its width **before** drawing the graph; a guessed width made it lay out twice.
   - Background must be the **linear** value `#030204` (for `#1d1820`) because the library skips colour management for the background.
   - Keep `OutputPass` last after bloom.
   - `@tweenjs/tween.js@25` must stay a direct dependency.
7. **WebGL:** always render maps through `Map3D` (not `Map3DInner` directly) so the WebGL check and fallback apply.
8. **Supabase writes:** the JS client doesn't throw on errors; check the returned `error`.
9. **Dev previews** only work in development; production returns 404 for `/dev/*`.
10. **Windows paths:** the folder has a space (`Ryze hack`); quote paths in shells.

## H8. Next steps, in order

1. Ask the user whether `.env.local` exists yet (don't ask for values). If not, walk them through H4.1 steps 1–3.
2. Apply migrations and run `rls.sql`. Record the result in the ledger.
3. Live run (P0 #5 in section 18). Fix breakages test-first. Record each fix.
4. Help the user create the GitHub repo and Vercel project; push; set env vars; check the deployed URL in a private window.
5. Help the user set up the pilot (a real map, the pilot code, the consent screen) and run it with 5 students.
6. Update `docs/DEVPOST.md` and `README.md` with real facts (test count, honest outcomes, `/try` cycle, pilot results **exactly as recorded**).
7. P1 items: Hindi, diagnosis screen spacing, planner on mobile, real-phone check.
8. Help with the video script (section 19) and the submission checklist (section 20).

## H9. Verification commands

Run all of these before saying anything is done:

```powershell
npx vitest run
```

```powershell
npx tsc --noEmit
```

```powershell
npx eslint app components lib
```

```powershell
npx next build
```

Then in the browser (dev server running):

- `/try`: run the full cycle (diagnose → learn → try again).
- `/dev/map`, `/dev/dashboard`, `/dev/subject`, `/dev/learn`: look at 390 px and 1280 px.
- Contrast and overflow audit: load each page in iframes at 320, 390 and 1280 px; check `scrollWidth <= clientWidth` and text contrast ≥ 4.5:1 (3:1 for large text). The last run found 0 failures on 7 pages.
- No-WebGL check: override `HTMLCanvasElement.prototype.getContext` to return `null` for `webgl*` before picking a concept on `/try`; the page must not crash and must show the concept list.

## H10. Who decides what

| Decision | Who |
|---|---|
| Anything Gemini-related | **The user**, always ask |
| Colours and look | The user has decided (beige main, mint action, indigo accent); small refinements are fine |
| What counts as a pilot result | Only the recorded data; the user publishes it |
| Pushing, deploying, merging to `main`, publishing | The user says yes first |
| Creating accounts, entering keys | The user does it themselves |
| Code structure, tests, fixes within scope | The agent, with a ledger ruling for anything non-obvious |

## H11. Skills used, and where they live

The project was built on another Claude account; every skill it used is now installed on this machine, so any account here has them. Downloaded on 15 Dec 2026 from the original sources and read before installing (no scripts run).

| Skill | Source | Installed in | Used for |
|---|---|---|---|
| **superpowers** (v7.1.0): `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `test-driven-development`, `verification-before-completion`, `systematic-debugging` and 8 more | github.com/obra/superpowers | `~/.claude/skills/<name>` | The design spec, the build plan, the `.superpowers/sdd` ledger, test-first fixes |
| `vedh-custom-ui` | the user's own | `~/.claude/skills/` | House style (contours, taped cards, extruded headline) |
| `design-taste-frontend` (taste-skill) | `~/.claude/skill-sources/taste-skill` | `~/.claude/skills/` (link) | Anti-generic checks, copy linter |
| `frontend-design` | github.com/anthropics/skills | repo `.claude/skills/` | Craft checks |
| `webapp-testing` | github.com/anthropics/skills | `~/.claude/skills/` | Browser checks (read only) |
| `threejs-*` (13: animation, asset-pipeline, fundamentals, geometry, interaction, lighting, loaders, materials, performance, postprocessing, react-three-fiber, shaders, textures) | github.com/cloudai-x/threejs-skills | repo `.claude/skills/` | 3D map, bloom, picking |
| `impeccable` | github.com/pbakaus/impeccable | `~/.claude/skills/` | "Less AI" pass (craft floor) |
| `unslop` | github.com/heydamir/unslop | `~/.claude/skills/` | "Less AI" pass |
| `emil-design-eng`, `apple-design` | github.com/emilkowalski/skills | `~/.claude/skills/` | Motion and press details |
| `3d-feature-objects` | github.com/MengTo/Skills | `~/.claude/skills/` | "How it works" turntable objects |
| `3d-ui` | github.com/sickn33/agentic-awesome-skills | `~/.claude/skills/` | Read; its card tilt was skipped |
| `web3d-integration-patterns` | github.com/freshtechbro/claudedesignskills | `~/.claude/skills/` | 3D architecture reference |
| `claude-api`, `dataviz` | built in | n/a | API reference; progress bars |

On this machine the superpowers skills are plain skills (`test-driven-development`), not namespaced (`superpowers:test-driven-development`) as on the old account. The plan's "REQUIRED SUB-SKILL" lines mean the same skills.
