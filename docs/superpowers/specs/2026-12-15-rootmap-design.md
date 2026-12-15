# Rootmap: design (v2, full platform)

*Working name, easy to change.* Ryze Hacks 2026, main track: AI in Education. It also touches Accessible Education (bilingual, dyslexia mode) and Wellbeing & Productivity (planner).
Deadline: **Fri 18 Dec, 1:15 PM IST** (Thu 17 Dec, 11:45 PM PST). Aim to submit by noon IST.

## Intent

A study platform for students. You sign in, add your subjects, and drop in your study materials. Rootmap turns them into a 3D map of every concept, laid out by what you need to know first.

The map is the heart of the app. AI learning tools act on its topics, and a planner (subjects, topics, to-dos, an exam calendar) keeps track of your actual study life. Rootmap **remembers** you across sessions: what you've mastered, the mistakes you keep making, and when your exams are. Students can **share their study stacks** so a classmate starts with a ready-made map.

The why: study tools explain whatever topic you ask about. But students are often stuck because of a gap *below* that topic, in something they're supposed to know already, and nothing finds it. Rootmap works on the student's own syllabus and remembers their progress, so every session builds on the last one.

## Goals

- One product with one look, built around the map, where every feature feeds the same picture of what you know.
- Sign-in with saved data. A **guest mode** so judges can try everything without signing up.
- Every feature fully working before the next one starts (Technical Execution is 25 marks).
- Anything the AI shows as "from your notes" cites a page.
- A beautiful, interactive interface: a loading screen, a landing page, 3D throughout, and smooth motion. Accessible to the standard of the `vedh-custom-ui` style.

## Non-goals

- Real-time collaboration, comments, or friend lists. Sharing is publish-and-copy.
- Native mobile apps (the web app is responsive).
- Reading scanned or handwritten PDFs (only X-ray and Triage photos use vision).
- Google sign-in (it needs a Google Cloud OAuth setup; a stretch goal at most).

## Anti-goals (failure even if it "works")

- The AI inventing content and presenting it as from the student's notes.
- Lots of features that half work. Cut rather than ship broken.
- A login screen blocking judges. Guest mode is always one click away.
- Publishing someone's uploaded PDFs. Shared stacks share the map and topics, never the source files.
- Storing real students' names in Triage.

## Screens and features

### A. Loading screen
- Shown on first load and while the app shell loads.
- The Rootmap mark draws itself while concept dots drift into a small graph, then it dissolves into the page.
- Under 1.5 s. It is skipped on repeat visits within the session and replaced by a fade under `prefers-reduced-motion`.

### B. Landing page (`/`)
- `vedh-custom-ui` layout: forest-green hero with an extruded headline and a 3D scene of floating concept "stickers" joined by threads that slowly form a map.
- Headline idea: "Find the gap behind the gap." One yellow primary button: **Try it free**. A ghost button: **Sign in**.
- Paper sections:
  - an interactive mini demo: a small pre-built 3D map you can rotate, plus a fake "I'm stuck on" run
  - feature cards
  - "How it works" in 3 steps
  - shared stacks from Explore
  - FAQ
- English/Hindi toggle in the header.

### C. Sign-in (`/login`)
- Email and password sign-up and sign-in, and **Continue as guest**, through Supabase Auth. Guest accounts are anonymous and can be upgraded later by adding an email.
- Magic links are not used: Supabase's free email limit would lock judges out.

### D. Dashboard (`/app`)
- Greeting.
- **Next exam countdown** cards.
- **Today's to-dos.**
- **Subjects** with a progress ring each (topics done, plus map mastery).
- **Continue where you left off**: the last map and last feature used.
- **"Rootmap remembers"**: a strip with the 2–3 most relevant memory items, for example "You often mix up chain rule and product rule".

### E. Subjects and topics (`/app/subjects`, `/app/subjects/[id]`)
- Add a subject (name, colour, icon). Inside it:
  - a **topic list** with a status (not started, in progress, done), checkboxes, reordering, and notes
  - the subject's **materials** (uploaded PDFs and pasted text)
  - the subject's **map**
  - its **exams**
- **Two sources of topics.** Typed by hand, or generated: building a map offers "Add these 24 concepts as topics?"
- **Topics and map nodes are linked.** A topic's status and its node's mastery show side by side.

### F. Planner (`/app/planner`)
- **Calendar:** month view, with a week view on small screens.
  - Add **exam / quiz / deadline** events tied to a subject, with a colour per subject.
  - Click a day to add an event or a to-do.
  - Days with exams are highlighted, with a countdown.
- **To-do list:** tasks with an optional due date and an optional subject/topic link. Tick to finish, filter by Today / Upcoming / Done.
- **Plan my revision (stretch):** pick an exam. The AI spreads to-dos for that subject's weakest topics (red, amber or grey nodes, and topics not done) over the days before it, and you confirm before they're added.

### G. Upload and the 3D map (`/app/map/[id]`)
- **Upload:** drop PDFs or paste text. Text is pulled out in the browser page by page, and the PDF file itself is saved to private storage.
- **Building the map:** the AI pulls out 20 to 40 concepts and the "you need this first" links. Each node has an id, a name, a 2-line summary, its source page(s), and a `fromNotes` flag. Prerequisites missing from the notes show as dashed "not in your notes" nodes.
- **No loops:** the layout needs a graph with no loops, so the server breaks any it finds by dropping the weakest link.
- **The 3D view:**
  - **height means depth**: foundations at the bottom, advanced topics on top
  - glowing nodes with a soft bloom effect, labels, and arrows that animate along the links
  - orbit, zoom and fly-to controls
  - search for a topic, then the camera flies to it
- **Node colours** (`vedh-custom-ui` palette, never alarm-red): grey = not tested, green = understood, amber = shaky, terracotta = gap.
- **Clicking a node** opens a side panel: summary, "from your notes, p. 12", mastery, linked topic status, what Rootmap remembers about this node, and the action buttons below.
- **2D fallback:** an accessible list view of the same map for screen readers, phones without WebGL, and reduced motion.

### H. AI features (run from a node, or from the top bar where noted)
1. **Root Cause** (the star feature).
   - Start from "I'm stuck on ___" or from a node.
   - Go down through the prerequisites, depth first. At each node ask 1–2 questions from the student's material, and grade the free-text answer as correct, partly correct or wrong, with a reason.
   - Correct → green, and don't go below it. Partly correct → amber, go below. Wrong → terracotta, go below.
   - The root cause is the lowest amber or terracotta node whose prerequisites are all green (or that has none). At most 8 nodes per run.
   - The camera flies along the route. Then: a short lesson with page cites, 3 graded practice questions, and a retest of the starting node.
2. **Find the Flaw.** The AI writes a worked solution with 1–2 mistakes planted on purpose, based on common misconceptions. The student clicks the wrong line(s) and explains why. Both are graded, then everything is revealed. Missed misconceptions go into memory.
3. **Teach-Back.** The student explains the topic by typing, or with a mic button that uses the browser's built-in speech-to-text. The AI plays a confused classmate and asks 2–4 naive follow-ups. The end report covers what was explained well, what was skipped and what was wrong, with cites.
4. **Mistake X-ray** (also in the top bar). Upload a photo of handwritten working. The AI finds the line where the reasoning broke, names the misconception, and gives 3 practice questions aimed at it.
5. **Exit-Ticket Triage** (teacher mode, `/app/teacher`). Pick a node, enter the question, and paste or upload the class's answers. The AI groups them by misconception, drafts a 5-minute re-teach and a check question per group, and colours the map by how much of the class is struggling. Answers are labelled Student 1, 2, …; the demo uses made-up answers.

Every feature writes its result to node mastery and to memory.

### I. Memory (`/app/memory`)
- Rootmap keeps a **learner memory** per user:
  - mastery history per node
  - misconceptions seen, with counts
  - strengths
  - preferences (explanation level, language)
  - a short log of sessions
- **The AI reads it.** The 5–10 most relevant items are added to the AI prompts (Root Cause skips nodes you recently proved; Find the Flaw targets your known misconceptions; Teach-Back asks about your weak spots).
- **The memory page** shows everything Rootmap remembers in plain words. Each item can be deleted, and "Forget everything" wipes it. This is good for trust, and judges like transparency.

### J. Sharing study stacks (`/explore`, `/s/[slug]`)
- **A stack** is one subject with its topic list, map (nodes, links, summaries) and optional exam type tag. It **never** includes the uploaded files or personal mastery.
- **Publish:** a toggle on the subject gives a public link `/s/[slug]`.
  - The public page shows the 3D map (read-only), the topic list, the author's display name, and a **"Copy to my library"** count.
  - Copying a stack creates your own subject and map with blank mastery.
- **Explore:** a grid of public stacks with search and subject tags, sorted by most copied or newest.
- **Seed content:** 4–6 public stacks so Explore isn't empty for judges.

### K. Settings
- Display name.
- Language: English or Hindi (UI chrome and AI replies).
- Dyslexia-friendly font (OpenDyslexic / Atkinson Hyperlegible) and text size.
- Reduce motion.
- Explanation level for the AI: school or college.
- Upgrade a guest account to email, sign out, delete account.

## Approaches considered

1. **Map as hub, with a planner and memory around it, on Supabase** *(chosen)*. One database for login, storage, sharing and memory. Guest mode uses Supabase anonymous sign-in, so there's a single data path.
2. **Everything saved in the browser, no backend.** The fastest to build, but no real login, no memory across devices, and no sharing. It fails the brief.
3. **Custom backend** (Auth.js + Postgres on Neon + file storage elsewhere). Full control, but three services to wire up and more auth code to get wrong in 2.5 days.

## How it's built (my calls)

- **App:** Next.js 15 (App Router, TypeScript), Tailwind CSS, shadcn/ui primitives restyled to `vedh-custom-ui` tokens, Motion (Framer Motion) for transitions, and lucide icons.
- **Backend:** Supabase.
  - **Auth:** email/password and anonymous sign-in.
  - **Postgres** with row-level security, so users only see their own rows and only published stacks are public.
  - **Storage:** a private `materials` bucket.
- **Database tables:**
  - `profiles`, `subjects`, `topics`, `materials` (extracted text with page markers)
  - `maps` (nodes, links as JSON), `mastery` (user, map, node, state, updated_at)
  - `memories` (user, kind, node?, text, weight, created_at)
  - `events` (exams/quizzes), `todos`
  - `stacks` (published copy: slug, subject snapshot, map snapshot, copies), `sessions_log`
- **3D:**
  - The map uses `react-force-graph-3d` with its layered mode set to root-at-the-bottom (`dagMode:'bu'`), custom node objects, and a bloom effect (three.js `UnrealBloomPass`).
  - The landing hero and loading screen use React Three Fiber + drei, with code split and loaded after first paint.
  - References: the installed `threejs-*` skills and the `vedh-custom-ui` HeroScene.
- **AI ($0 budget):**
  - **Google Gemini free tier**, model `gemini-3.8-flash` (free input and output tokens; handles text, images and JSON output), called only from server routes through the `@google/genai` SDK with a JSON response schema generated from Zod.
  - **Provider-neutral:** everything goes through one `callJSON()` function, so switching to Claude or another provider later means changing one file.
  - **Free-tier catch:** Google may use free-tier content to improve its products. So:
    - the app shows a short notice on upload: "Don't upload personal information"
    - the demo uses only OpenStax and made-up content
    - Triage never sends names
  - **Saving the free quota** (limits are per project and reset daily, so they must last through judging):
    - AI results are cached in the database: a map per material, and questions per node (reused for 24 h)
    - each user gets a daily AI action limit (50 for guests, 150 for accounts), with a friendly message when it runs out
    - the landing page demo map and the scripted demo run use saved JSON, with no AI calls
    - on a rate-limit error, retry once with backoff, then show "Rootmap is busy, try again in a minute"
  - **Routes:** `/api/ai/map`, `questions`, `grade`, `lesson`, `flaw`, `teachback`, `xray`, `triage`, `plan`.
  - Each route loads the user's relevant memory and source text on the server.
- **PDF text:** `pdfjs-dist` in the browser. Cap about 60 pages / 120k characters, with a warning if cut.
- **Design skills used:** `vedh-custom-ui` (house style, takes priority), `frontend-design` and `design-taste-frontend` (craft and anti-generic checks), `threejs-*` (3D), and `dataviz` (progress rings and charts).
- **Secrets:** the Gemini key and Supabase service key live only in `.env.local` and Vercel environment variables. `.env.example` lists the names. Nothing secret goes in git.
- **Demo content:** OpenStax *Calculus Volume 1* and *Biology 2e* chapters (CC BY 4.0, credited), plus seeded public stacks.
- **Errors:** every AI call retries once, then shows a friendly message. Empty or scanned PDF, too-short answer and offline states are all handled. No blank screens.

## Needs from the user (can't be done for them)

1. **Gemini API key** (free): sign in at aistudio.google.com with a Google account → Get API key. No card needed.
2. **Supabase project** (free) → Project URL, anon key and service role key. In its settings, **turn on anonymous sign-ins** and **turn off email confirmation**.
3. **GitHub repo** (public, for the submission) and a **Vercel** account linked to it.
4. **Ryze Submission ID**, from ryzeapp.org/hackathon.

## Build order and cut lines

Starts Tue 15 Dec evening. Each block ends deployed and checked in the browser.

| # | Block | Done means |
|---|---|---|
| 1 | Set up the project, design tokens, fonts, layout shell, loading screen | App shell runs in the house style |
| 2 | Supabase schema + row-level security, sign-in (email + guest), profiles | Sign up, guest, sign out all work; rows locked to their owner |
| 3 | Subjects + topics + to-dos + calendar + exams | Full CRUD, saved, dashboard shows them |
| 4 | Upload → `/api/ai/map` → 3D map + node panel + 2D list | A real PDF becomes a map; topics are offered from it |
| 5 | **Root Cause** end to end + mastery + memory writes | Full run on the demo PDF and on one PDF it hasn't seen |
| 6 | Landing page with 3D hero | Looks finished at 1440 and 375 wide, no console errors |
| 7 | Sharing: publish, `/s/[slug]`, Explore, copy, seed stacks | Copy works across two accounts |
| 8 | Memory page + memory fed into prompts | Items appear after use, delete works |
| 9 | Find the Flaw | Full loop works |
| 10 | Mistake X-ray | Works on 3 real photos |
| 11 | Teach-Back (text, then mic) | Full conversation + report |
| 12 | Triage (teacher mode) | Groups 15 made-up answers sensibly |
| 13 | Plan my revision, Hindi for AI replies, settings polish | Stretch |
| 14 | Final check, README, video, Devpost write-up | Submitted by noon Fri with ID + track opt-in |

**Cut order if behind:** 13 → 12 → 11 → 10 → 9.
**Never cut:** 1–8 and 14.
**Hard rule:** a block isn't started until the block before it works on the live deploy.

## Left to the builder

- Exact prompts. Iterate on the demo PDFs and one unseen PDF.
- Visual details within the house style.
- Camera and animation timing.
- Copy for empty and error states.
- Seed stack contents.
