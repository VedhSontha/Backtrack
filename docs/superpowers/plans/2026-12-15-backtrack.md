# Backtrack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A study platform: sign in or use a guest account, add subjects and topics, plan exams and to-dos, drop materials to get a 3D concept map, and run AI learning features on it (Root Cause, Find the Flaw, Teach-Back, Mistake X-ray, Triage). Backtrack remembers each learner, and stacks can be shared.

**Architecture:**
- Next.js App Router app. Server routes call Claude with typed JSON output. Supabase provides auth (email/password + anonymous guest), Postgres with row-level security, and private file storage.
- Pure logic lives in `lib/` and is unit-tested with Vitest: graph repair, the Root Cause engine, mastery, memory selection, stack snapshots, PDF chunking. UI is checked in the browser at 1440 and 375 px.

**Tech Stack:**
- Next.js 15 + React 19 + TypeScript, Tailwind CSS 4, shadcn/ui (restyled), Motion, lucide-react.
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`).
- `@google/genai` + `zod` (v4).
- `react-force-graph-3d` + `three`, `@react-three/fiber` + `@react-three/drei`, `pdfjs-dist`, `date-fns`.
- Vitest.

**Spec:** `docs/superpowers/specs/2026-12-15-backtrack-design.md`

## Global Constraints

**Model and AI calls ($0 budget)**
- Model: Gemini free tier `gemini-3.8-flash`, through `@google/genai`, with `responseMimeType: 'application/json'` + `responseJsonSchema` from `z.toJSONSchema(schema)` (Zod 4).
- Every AI call goes through `callJSON()` (Task 5). Never call the SDK elsewhere, so the provider can be swapped in one file.
- **Free-quota protection:**
  - per-user daily AI action limit (`AI_DAILY_LIMIT_GUEST=50`, `AI_DAILY_LIMIT_USER=150`), counted in the `ai_usage` table
  - maps are cached per material hash
  - questions are cached per `(map_id,node_id)` for 24 h
  - landing page demo = saved JSON, no AI calls
  - a 429 from Gemini → one retry after 2 s → `AIError('busy')`
- **Upload notice:** "Don't upload personal information. AI is provided on a free tier."

**Secrets**
- `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_URL` exist only in `.env.local` and Vercel environment variables, never in git.
- Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` reach the browser.

**Map and Root Cause limits**
- Map size: 20–40 nodes.
- Root Cause: at most 8 nodes tested per run.
- PDF cap: 60 pages or 120,000 characters, with a visible warning when cut.
- Mastery values: `'untested' | 'green' | 'amber' | 'gap'`.

**Look and feel (`vedh-custom-ui` house style, read `C:\Users\vedhr\.claude\skills\vedh-custom-ui\SKILL.md` + `references/`)**
- Mastery colours use the house palette. "Gap" is terracotta, never alarm-red.
- Fonts are self-hosted with `@fontsource-variable/*`. No Google Fonts request.
- One yellow primary action per screen.
- Animate only `transform`/`opacity`, with the `--swift` easing.
- Every animation is gated by `prefers-reduced-motion: no-preference`.

**Accessibility**
- Skip link, `:focus-visible` ring, touch targets ≥ 44 px, native `<dialog>` for modals, decoration `aria-hidden`.

**Guests and privacy**
- **Continue as guest** is reachable from the landing page and `/login` in one click.
- Shared stacks never include uploaded files, extracted text, mastery or memory.
- Triage answers are labelled `Student N`. No names are stored.

**Copy**
- AI-generated text is labelled as AI-generated.
- "From your notes" appears only next to a page cite.

**Skills to load at the owning tasks**
- `vedh-custom-ui`, `frontend-design` (`.claude/skills/frontend-design`), `design-taste-frontend` (tasks 1, 8, 16)
- `threejs-react-three-fiber`, `threejs-postprocessing`, `threejs-interaction`, `threejs-performance` (tasks 6, 8)
- `dataviz` (tasks 3, 4)

## Review Focus

1. **A scanned or empty PDF, or one over the cap.** The user sees "This PDF has no readable text" or "Using the first 60 pages", never a crash or a silent cut. Tests: Task 5 `chunk.test.ts`.
2. **The AI returns a refusal, malformed JSON, or times out.** One retry, then a friendly `AIError` message in the UI, never a blank panel. Tests: Task 5 `callJSON.test.ts` (mocked client).
3. **The AI graph has a loop, a link to an unknown node id, a duplicate id, or more than 40 nodes.** It is cleaned up into a valid graph with no loops. Tests: Task 5 `dag.test.ts`.
4. **A guest refreshes, closes the tab, or upgrades to an email account.** Their data persists and stays theirs. Tests: Task 2 browser check (refresh) + `upgradeGuest` check.
5. **A logged-out visitor opens `/s/[slug]`.** They see the stack. They can't read the owner's materials, mastery or memory, and can't open unpublished stacks. Tests: Task 9 `snapshot.test.ts` + RLS SQL check.

---

### Task 1: Project setup, design system, app shell, loading screen

**Files:**
- Create: the Next.js app at the repo root (`app/`, `components/`, `lib/`), `.gitignore` (includes `.env*.local`), `.env.example`, `vitest.config.ts`
- Create: `app/globals.css` (house tokens from `vedh-custom-ui/assets/tokens.css`), `app/layout.tsx` (fonts, skip link, `<LoadingScreen/>`)
- Create: `components/shell/AppShell.tsx` (sidebar on desktop, bottom dock on mobile: Dashboard, Subjects, Planner, Maps, Explore, Memory, Teacher, Settings)
- Create: `components/shell/LoadingScreen.tsx`, `components/ui/*` (shadcn: button, input, dialog, sheet, tabs, checkbox, toast, tooltip, progress, dropdown)
- Create: `lib/i18n.ts`

**Interfaces:**
- Produces:
  - `t(en: string, hi: string): string` and the `useLang(): { lang: 'en'|'hi', setLang }` hook (stored in localStorage `backtrack.lang`)
  - `<AppShell>{children}</AppShell>`
  - CSS variables: `--forest --paper --sun --orange --ink --m-untested --m-green --m-amber --m-gap --swift`

- [ ] **Step 1: Set up the project**
  - Run `npx create-next-app@latest . --ts --tailwind --app --eslint --src-dir=false --import-alias "@/*" --use-npm`, then `git init`.
  - Install the deps listed in Tech Stack, then `npx shadcn@latest init`.
- [ ] **Step 2: Load the design skills** (`vedh-custom-ui`, `frontend-design`, `design-taste-frontend`). Port the tokens. Add the `--m-*` mastery colours from the house palette (green = leaf, amber = sun-dark, gap = terracotta, untested = stone).
- [ ] **Step 3: Implement `LoadingScreen`.**
  - The Backtrack mark draws itself (SVG `stroke-dashoffset`) while 7 dots drift into a small graph, then it fades out.
  - At most 1.5 s, shown once per session (`sessionStorage.backtrack.seenIntro`).
  - Under reduced motion it becomes a 200 ms fade.
- [ ] **Step 4: Verify.** `npm run dev`, open `/` at 1440 and 375 px. The loading screen plays once and doesn't replay on refresh in the same tab; no console errors; `npm run lint` is clean.
- [ ] **Step 5: Commit** `chore: scaffold backtrack with house design system and loading screen`.

### Task 2: Supabase schema, row-level security, auth (email + guest)

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `scripts/db-apply.mjs` (applies the SQL files with `pg` using `SUPABASE_DB_URL`)
- Create: `lib/supabase/server.ts`, `lib/supabase/client.ts`, `lib/supabase/admin.ts`, `middleware.ts`
- Create: `app/login/page.tsx`, `app/auth/actions.ts`, `lib/db/types.ts`

**Interfaces:**
- Produces:
  - `createServerSupabase(): SupabaseClient` (cookie-based, for server components and route handlers), `createBrowserSupabase()`, `createAdminSupabase()` (service role, server only)
  - Server actions: `signUp(email, password, displayName)`, `signIn(email, password)`, `continueAsGuest()` (`auth.signInAnonymously` + profile row), `upgradeGuest(email, password)` (`auth.updateUser`), `signOut()`
  - Middleware sends unauthenticated `/app/*` requests to `/login?next=…`
- Tables (all with `id uuid pk default gen_random_uuid()`, `user_id uuid references auth.users on delete cascade`, `created_at timestamptz default now()` unless noted):
  - `profiles(id = auth uid, display_name, lang, settings jsonb)`
  - `subjects(name, color, icon, published bool default false)`
  - `topics(subject_id, title, status text check in ('not_started','in_progress','done'), position int, notes, node_id text null)`
  - `materials(subject_id, filename, storage_path, text text, pages int)`
  - `maps(subject_id, title, nodes jsonb, links jsonb)`
  - `mastery(map_id, node_id text, state text, updated_at)` with unique `(user_id, map_id, node_id)`
  - `memories(kind text check in ('misconception','strength','preference','session'), map_id null, node_id null, text, weight int default 1)`
  - `events(subject_id null, kind text check in ('exam','quiz','deadline'), title, starts_at timestamptz)`
  - `todos(title, due_date date null, subject_id null, topic_id null, done bool default false)`
  - `stacks(slug text unique, subject_id, title, description, tags text[], snapshot jsonb, copies int default 0, author_name)`
  - `class_answers(map_id, node_id, question, answers jsonb, result jsonb)`
  - `flaw_rounds(map_id, node_id, problem text, steps jsonb, flaw_ids text[], fixes jsonb)`: the server keeps the answers, so the browser never sees them
  - `ai_usage(day date, count int)` with unique `(user_id, day)`
  - `ai_cache(key text unique, value jsonb, expires_at timestamptz)`: server-only, no client policies
  - add `content_hash text` to `materials`
- Row-level security: owner-only `all` policies on every table. On `stacks`: public `select` for everyone, owner-only for write. Storage bucket `materials` is private, with the path prefix `{user_id}/`.
- RPC `increment_stack_copies(slug text)` (security definer).

- [ ] **Step 1: Write the migration SQL** with the tables, indexes on `(user_id)` and `(map_id)`, the policies and the RPC.
- [ ] **Step 2: Write the RLS check** `supabase/tests/rls.sql`: as user A, insert a subject; as user B, `select` it, which must return 0 rows; as `anon`, `select` from `stacks` succeeds and from `subjects` returns 0 rows.
- [ ] **Step 3: Apply** with `node scripts/db-apply.mjs` and run `rls.sql`. Expected: every assertion `NOTICE` says PASS.
- [ ] **Step 4: Implement the clients, middleware, login page and actions.**
  - The login page has a house-style card with a Sign in / Create account toggle and a **Continue as guest** link.
  - Errors are shown inline.
- [ ] **Step 5: Verify in the browser.**
  - Guest → lands on `/app`; refresh stays signed in.
  - Create account → sign out → sign in works.
  - Guest → Settings → upgrade with an email; the same data is still there.
- [ ] **Step 6: Commit** `feat: supabase schema, RLS and auth with guest mode`.

### Task 3: Subjects and topics

**Files:**
- Create: `lib/db/subjects.ts`, `lib/db/topics.ts` (server functions)
- Create: `app/app/subjects/page.tsx`, `app/app/subjects/[id]/page.tsx`, `components/subjects/*` (SubjectCard with progress ring, TopicList with checkbox, status chip, drag reorder, notes)
- Create: `lib/progress.ts` + `lib/progress.test.ts`

**Interfaces:**
- Produces:
  - `listSubjects()`, `createSubject({name,color,icon})`, `updateSubject`, `deleteSubject`
  - `listTopics(subjectId)`, `createTopics(subjectId, titles: string[], nodeIds?: string[])`, `updateTopic(id, patch)`, `reorderTopics(subjectId, ids[])`
  - `subjectProgress(topics: {status}[], mastery?: Mastery[]): { done: number; total: number; pct: number; masteredPct: number }`

- [ ] **Step 1: Write the failing test.** `subjectProgress([{status:'done'},{status:'in_progress'},{status:'not_started'},{status:'done'}])` gives `{done:2,total:4,pct:50}`. An empty list gives `pct:0` (no NaN). `masteredPct` counts `green` / total mastery.
- [ ] **Step 2: Run** `npx vitest run lib/progress.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `subjectProgress`, then the data functions and pages.
  - Topic status cycles not started → in progress → done.
  - The checkbox marks done.
  - Changes update the screen immediately and roll back if saving fails.
- [ ] **Step 4: Run the tests (PASS) and verify in the browser.** Add a subject → add 5 topics → tick 2 → the ring shows 40% → refresh keeps it.
- [ ] **Step 5: Commit** `feat: subjects and topics with progress`.

### Task 4: Planner (to-dos, calendar, exams) and dashboard

**Files:**
- Create: `lib/db/todos.ts`, `lib/db/events.ts`, `lib/planner.ts` + `lib/planner.test.ts`
- Create: `app/app/planner/page.tsx`, `components/planner/{MonthCalendar,WeekStrip,EventDialog,TodoList}.tsx`
- Create: `app/app/page.tsx` (dashboard), `components/dashboard/*`

**Interfaces:**
- Produces:
  - `listTodos(filter:'today'|'upcoming'|'done')`, `createTodo`, `toggleTodo`, `deleteTodo`
  - `listEvents(fromISO, toISO)`, `createEvent`, `updateEvent`, `deleteEvent`
  - `daysUntil(dateISO: string, now: Date): number`
  - `monthGrid(year: number, month0: number, weekStartsOn: 1): Date[][]` (6 rows × 7)
  - `nextExams(events, now, n): Event[]`

- [ ] **Step 1: Write the failing tests.**
  - `daysUntil('2026-12-18T09:00:00+05:30', new Date('2026-12-15T16:00:00+05:30')) === 3` (counts calendar days in local time).
  - `monthGrid(2026, 11, 1)` has 6 rows; `[0][0]` is Mon 30 Nov 2026; it contains 31 Dec.
  - `nextExams` skips past events and kind `deadline`, sorted ascending.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement the helpers, data functions and UI.**
  - Month calendar with subject-coloured event pills; click a day to open `EventDialog` (event or to-do); week strip under 640 px.
  - To-do list with filters and optional subject/topic links.
  - Dashboard:
    - next-exam countdown cards
    - today's to-dos
    - subject rings
    - "Continue where you left off"
    - an empty "Backtrack remembers" strip, filled in Task 10
- [ ] **Step 4: Run the tests (PASS) and verify in the browser.** An exam on 18 Dec shows "3 days" on the dashboard; a to-do ticked on the planner shows as done on the dashboard.
- [ ] **Step 5: Commit** `feat: planner calendar, todos, exams and dashboard`.

### Task 5: AI client, PDF ingestion, map building

**Files:**
- Create: `lib/ai/client.ts` + `lib/ai/callJSON.test.ts`, `lib/ai/schemas.ts`, `lib/ai/prompts/map.ts`
- Create: `lib/pdf/extract.ts` (browser, pdfjs), `lib/pdf/chunk.ts` + `lib/pdf/chunk.test.ts`
- Create: `lib/graph/dag.ts` + `lib/graph/dag.test.ts`, `lib/graph/types.ts`
- Create: `app/api/ai/map/route.ts`, `lib/db/maps.ts`, `lib/db/materials.ts`
- Create: `components/upload/DropZone.tsx` (in the subject page: drop PDFs or paste text → progress steps "Reading pages… Finding concepts… Linking prerequisites…")

**Interfaces:**
- Produces:
  - `type Mastery = 'untested'|'green'|'amber'|'gap'`
  - `interface MapNode { id: string; name: string; summary: string; pages: number[]; fromNotes: boolean }`
  - `interface MapLink { source: string; target: string; strength: number }` (source = prerequisite, target = dependent)
  - `interface ConceptMap { id: string; subjectId: string; title: string; nodes: MapNode[]; links: MapLink[] }`
  - `type AIPart = { text: string } | { image: { base64: string; mediaType: string } }`
  - `callJSON<T>(opts: { userId: string; schema: z.ZodType<T>; system: string; parts: AIPart[]; cacheKey?: string; cacheTtlH?: number }): Promise<T>`
    - Enforces the daily limit and checks `ai_cache` first.
    - Retries once on invalid JSON or a 429.
    - Throws `AIError { code: 'blocked'|'invalid'|'busy'|'limit'|'api', userMessage: string }`.
    - The client is injectable for tests via `setAIClientForTests()`.
  - `chunkPages(pages: string[], caps = { maxPages: 60, maxChars: 120_000 }): { text: string; pagesUsed: number; truncated: boolean; empty: boolean }`
    - The text is `[page n]\n…` blocks.
  - `sanitizeGraph(raw: { nodes: MapNode[]; links: MapLink[] }): { nodes; links }`
    - Dedupes ids, drops links to unknown ids and self-links, keeps at most 40 nodes (the most linked), and breaks loops by removing the weakest link in each loop found.
  - `depths(graph): Record<string, number>` (0 = no prerequisites)
  - `prerequisitesOf(graph, id): string[]`
  - `POST /api/ai/map { subjectId, materialIds: string[] }` → `ConceptMap`

- [ ] **Step 1: Write the failing tests.**
  - `chunk.test.ts`:
    - 3 pages give `[page 1]` … `[page 3]`.
    - All-whitespace pages give `empty:true`.
    - 70 pages give `pagesUsed:60, truncated:true`.
    - Text over 120k characters is cut at a page boundary with `truncated:true`.
  - `dag.test.ts`:
    - The loop a→b→c→a with strengths 0.9/0.8/0.2 drops the c→a link.
    - A link to `zzz` is dropped.
    - A duplicate id `x` is kept once.
    - 50 nodes are reduced to 40.
    - `depths` on fractions→slope→derivative→chain gives 0/1/2/3.
  - `callJSON.test.ts` (inject a fake client and an in-memory usage/cache store):
    - The first reply invalid and the second valid → returns the second.
    - Two invalid replies → throws `AIError` with code `invalid`.
    - A blocked (safety) finish reason → throws code `blocked`.
    - Two 429s → throws code `busy`.
    - The 51st call by a guest in a day → throws code `limit` without calling the model.
    - The same `cacheKey` twice → the model is called once.
- [ ] **Step 2: Run** `npx vitest run lib`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `callJSON` uses `ai.models.generateContent({ model: 'gemini-3.8-flash', contents, config: { systemInstruction, responseMimeType:'application/json', responseJsonSchema } })`, then `schema.safeParse(JSON.parse(text))`.
  - Check the `@google/genai` README for exact field names before writing. Confirm with one live call that the model accepts both image parts and the JSON schema.
  - The map cache key is `map:${sha256(material texts)}`.
  - The map prompt asks for 20–40 concepts with `pages` taken from the `[page n]` markers. Prerequisites not in the notes get `fromNotes:false`. Strength runs 0–1.
  - The route: loads material text with the server client (only the user's own), calls `callJSON`, runs `sanitizeGraph`, saves the map, and returns it.
  - Stores the uploaded PDF in Storage at `{uid}/{subjectId}/{filename}`.
- [ ] **Step 4: Run the tests (PASS), then try it for real.** Upload an OpenStax Calculus chapter PDF (`public/demo/`, credited). The map has 20–40 nodes and `depths` has at least 3 levels. Also upload a scanned PDF: the message "This PDF has no readable text" appears.
- [ ] **Step 5: Commit** `feat: AI client, PDF ingestion and concept-map generation`.

### Task 6: 3D map view, node panel, list view, topics from the map

**Files:**
- Create: `app/app/map/[id]/page.tsx`, `components/map/{Map3D,NodePanel,MapList,MapToolbar,Legend}.tsx`, `lib/db/mastery.ts`, `lib/mastery.ts` + `lib/mastery.test.ts`

**Interfaces:**
- Consumes: `ConceptMap`, `depths`, `prerequisitesOf` (Task 5); `createTopics` (Task 3).
- Produces:
  - `getMastery(mapId): Record<string, Mastery>`, `setMastery(mapId, nodeId, state)`
  - `nextMastery(prev: Mastery, verdict: 'correct'|'partial'|'wrong'): Mastery` (correct → green, partial → amber, wrong → gap)
  - `<Map3D map mastery focusId? onSelect(id) flyTo(id) highlightPath?: string[] readOnly? />` (a `forwardRef` handle with `flyTo(id)` and `pulse(id)`)

- [ ] **Step 1: Write the failing test.** `nextMastery` gives exactly the mapping above whatever `prev` is (latest evidence wins).
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Load the `threejs-*` skills.
  - `Map3D`:
    - `react-force-graph-3d` loaded with `dynamic(..., { ssr:false })`, `dagMode:'bu'`, `dagLevelDistance` about 60
    - nodes are a glowing sphere (`MeshStandardMaterial` with emissive set to the mastery colour) plus a label sprite
    - `fromNotes:false` nodes are wireframe/dashed
    - bloom via `postProcessingComposer().addPass(new UnrealBloomPass(...))`
    - link particles show the "you need this first" direction
    - camera `flyTo` uses `cameraPosition(..., 1200ms)`
    - the render loop pauses when off-screen
  - `NodePanel` (a sheet):
    - summary, "From your notes · p. 12", a mastery chip, the linked topic status
    - action buttons: Root Cause, Find the Flaw, Teach-Back, Mistake X-ray (each disabled until its task ships)
  - `MapList`: a 2D accessible list grouped by depth. It's the default for reduced motion or no WebGL, with a toggle.
  - After the first map build, a toast asks "Add 24 concepts as topics?", which calls `createTopics` with `nodeIds`.
- [ ] **Step 4: Run the tests (PASS) and verify in the browser.**
  - The map renders with foundations at the bottom.
  - Click a node → the panel opens; search → the camera flies to it.
  - Under reduced motion the list view shows.
  - At 375 px, touch orbit works.
  - No console errors.
- [ ] **Step 5: Commit** `feat: 3D concept map with node panel and list view`.

### Task 7: Root Cause

**Files:**
- Create: `lib/rootcause/engine.ts` + `lib/rootcause/engine.test.ts`
- Create: `lib/ai/prompts/{questions,grade,lesson}.ts`
- Create: `app/api/ai/questions/route.ts`, `app/api/ai/grade/route.ts`, `app/api/ai/lesson/route.ts`
- Create: `components/features/RootCause/{RootCauseRunner,QuestionCard,LessonView}.tsx`, `lib/db/memories.ts`

**Interfaces:**
- Consumes: `prerequisitesOf`, `depths`, `nextMastery`, `setMastery`, `Map3D.flyTo/pulse`.
- Produces:
  - `type Verdict = 'correct'|'partial'|'wrong'`
  - `interface RCState { target: string; stack: string[]; verdicts: Record<string, Verdict>; tested: number; done: boolean; root: string | null }`
  - `startRun(graph, targetId, knownGreen: Set<string>): RCState`
  - `nextNode(state): string | null`
  - `recordVerdict(state, graph, nodeId, v: Verdict, knownGreen: Set<string>): RCState`
  - Routes:
    - `POST /api/ai/questions { mapId, nodeId, count: 1|2 }` → `{ questions: { id, prompt, kind:'short' }[] }`
    - `POST /api/ai/grade { mapId, nodeId, question, answer }` → `{ verdict: Verdict, reason: string, misconception?: string }`
    - `POST /api/ai/lesson { mapId, nodeId }` → `{ lesson: string; cites: number[]; practice: { prompt: string }[] }` (3 items)
  - `addMemory({kind, mapId?, nodeId?, text})`: increments `weight` if the same `(kind,node_id,text)` already exists

The search, depth first from the target:

```
startRun: stack=[target]
nextNode: pop the stack until a node is found that has no verdict and is not in knownGreen. null when the stack is empty or tested == 8.
recordVerdict(v): verdicts[n]=v; tested++
  if v != 'correct': push prerequisitesOf(n), shallowest first, so the deepest is popped first
done = nextNode(state) === null
root = among nodes with verdict partial|wrong whose every prerequisite is 'correct' or in knownGreen (or that have no prerequisites):
       the one with the smallest depth (most foundational); tiebreak by first visited
```

- [ ] **Step 1: Write the failing tests** on the fixture `fractions → slope → derivative → chainRule`, plus `algebra → derivative`.
  - chainRule wrong, derivative wrong, slope wrong, fractions correct, algebra correct → `root === 'slope'`, `tested === 5`.
  - chainRule correct → `done` immediately, `root === null`.
  - `knownGreen = {fractions}` → fractions is never asked.
  - A 12-deep chain, all wrong → stops at `tested === 8` and `root` is the deepest gap found so far.
  - partial is treated like wrong for descending and for root.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the engine, prompts, routes and UI.
  - Prompts are given the node's page text (pages from `node.pages`) and the user's memory items for that node (Task 10 adds selection; until then, none).
  - Runner flow:
    1. "I'm stuck on" input (fuzzy-matched to a node) or launched from the node panel
    2. for each node: `flyTo` → questions → grade → `setMastery` → `pulse`
    3. the path is highlighted
    4. result card "Your root cause: **Slope**"
    5. `LessonView` with cites + 3 graded practice questions
    6. "Retest {target}" button
  - Every wrong/partial verdict with a `misconception` calls `addMemory('misconception', …)`. A correct one calls `addMemory('strength', …)` once per node.
- [ ] **Step 4: Run the tests (PASS), then do a real run on the demo PDF and on one unseen PDF.** The nodes change colour live and the root is plausible; a scanned map is never reached.
- [ ] **Step 5: Deploy to Vercel** (environment variables set by the user) and repeat the run on the live URL.
- [ ] **Step 6: Commit** `feat: Root Cause diagnosis with lesson and retest`.

### Task 8: Landing page with 3D hero

**Files:**
- Create: `app/page.tsx` (marketing page), `components/landing/{Hero,HeroScene,DemoMap,FeatureCards,HowItWorks,StackShowcase,FAQ,Footer}.tsx`, `public/demo/demo-map.json`

**Interfaces:**
- Consumes: `Map3D` (read-only, using `demo-map.json`), `t()`.

- [ ] **Step 1: Load the design skills** (`vedh-custom-ui`, `frontend-design`, `design-taste-frontend`, `threejs-react-three-fiber`). Build to the `vedh-custom-ui` layout recipe:
  - forest hero, extruded headline "Find the gap behind the gap."
  - `HeroScene`: R3F floating die-cut concept stickers (fraction, slope, atom, DNA, sigma, pencil, graph, bulb) joined by threads that slowly settle into a small map
    - lazy-loaded after first paint
    - parallax that follows the pointer
    - still frame under reduced motion
  - one yellow **Try it free** button → `continueAsGuest`, and a ghost **Sign in** button
  - paper sections:
    - `DemoMap`: rotate the map, plus a scripted "I'm stuck on chain rule" run that colours nodes, with no AI call
    - feature cards and "How it works"
    - `StackShowcase`: top 3 public stacks, filled in Task 9
    - FAQ
  - EN/HI toggle.
- [ ] **Step 2: Verify in the browser** at 1440×900 and 375×812.
  - No sticker covers text or controls.
  - `document.documentElement.scrollWidth === innerWidth`.
  - Reduced motion gives a still frame.
  - Lighthouse accessibility ≥ 95.
  - No console errors on `npm run build && npm start`.
- [ ] **Step 3: Commit** `feat: landing page with 3D hero and live demo map`.

### Task 9: Sharing study stacks

**Files:**
- Create: `lib/stacks/snapshot.ts` + `lib/stacks/snapshot.test.ts`, `lib/db/stacks.ts`
- Create: `app/explore/page.tsx`, `app/s/[slug]/page.tsx`, `components/stacks/{PublishDialog,StackCard,CopyButton}.tsx`
- Create: `scripts/seed-stacks.mjs`

**Interfaces:**
- Produces:
  - `buildSnapshot(subject, topics, map): StackSnapshot`
  - `StackSnapshot = { subject: { name, color, icon }, topics: { title, nodeId }[], map: { title, nodes: MapNode[], links: MapLink[] } | null }`
  - `slugify(title): string` (lowercase, dashes, plus a 6-character random suffix)
  - `publishStack(subjectId, { description, tags })`, `unpublishStack(subjectId)`, `listStacks({ q?, tag?, sort:'copies'|'new' })`, `getStack(slug)`, `copyStack(slug): Promise<subjectId>` (creates a subject, topics and map with no mastery, and calls `increment_stack_copies`)

- [ ] **Step 1: Write the failing tests.**
  - `buildSnapshot` output has no keys `user_id`, `materials`, `text`, `mastery`, `storage_path`, `notes` at any depth (check by walking the object recursively).
  - Topic `status` is reset (not included).
  - `slugify('Calc 1: Limits!')` matches `/^calc-1-limits-[a-z0-9]{6}$/`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - A Publish toggle on the subject page opens `PublishDialog`.
  - The `/s/[slug]` page renders without login: read-only `Map3D`, topic list, author, copy count, and a **Copy to my library** button (sends logged-out visitors to `/login?next=`).
  - `/explore`: search, tag chips, sort.
  - The seed script publishes 5 stacks from the demo PDFs under a "Backtrack Team" profile.
- [ ] **Step 4: Run the tests (PASS) and verify in the browser.**
  - In a private window (logged out), `/s/<slug>` loads.
  - Querying `subjects` with the anon key returns 0 rows.
  - User B copies user A's stack → B has the subject, map and topics with all mastery `untested`; the copy count goes up by 1.
- [ ] **Step 5: Commit** `feat: publish, explore and copy study stacks`.

### Task 10: Memory page and memory in prompts

**Files:**
- Create: `lib/memory/select.ts` + `lib/memory/select.test.ts`, `app/app/memory/page.tsx`, `components/memory/*`
- Modify: `app/api/ai/*/route.ts` (add the selected memory to the system prompt), `components/dashboard/*` (fill in the memory strip), `lib/rootcause` callers (pass `knownGreen` from mastery `green` updated less than 7 days ago)

**Interfaces:**
- Produces:
  - `selectMemories(all: Memory[], ctx: { nodeId?: string; mapId?: string }, k = 8): Memory[]`
    - Score = weight×2 + (same node ? 5 : 0) + (same map ? 2 : 0) + recency (0–3 over 30 days). Take the top k, with at most 1 `preference` item.
  - `memoryToPrompt(ms: Memory[]): string`, starting "What you know about this learner (use it, don't mention it unless helpful):"
  - `deleteMemory(id)`, `forgetEverything()`

- [ ] **Step 1: Write the failing tests.**
  - A same-node misconception with weight 3 ranks above another-map strength with weight 5.
  - `k` is respected.
  - Empty input gives `[]` and `memoryToPrompt([])` gives `''`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The memory page is grouped by kind, in plain words, with a count chip ("seen 3×"), a delete button per item, and **Forget everything** (confirmed with a `<dialog>`).
  - The dashboard strip shows the top 3.
- [ ] **Step 4: Run the tests (PASS) and verify in the browser.** After a Root Cause run, the memory page shows the misconception. Delete it and it's gone after refresh. A second Root Cause run within 7 days skips the green nodes.
- [ ] **Step 5: Commit** `feat: learner memory with transparency page`.

### Task 11: Find the Flaw

**Files:**
- Create: `lib/ai/prompts/flaw.ts`, `app/api/ai/flaw/route.ts`, `components/features/FindTheFlaw/*`, `lib/flaw.ts` + `lib/flaw.test.ts`

**Interfaces:**
- Produces:
  - `POST /api/ai/flaw { mode:'create', mapId, nodeId }` → `{ problem: string; steps: { id: string; text: string }[]; flawIds: string[] }`
    - The route saves the round to `flaw_rounds` and returns `{ roundId, problem, steps }` to the browser. `flawIds` is not sent to the browser.
  - `POST /api/ai/flaw { mode:'grade', roundId, picked: string[], explanation: string }` → `{ foundAll: boolean; correctPicks: string[]; missed: { id, misconception, fix }[]; explanationVerdict: Verdict; reason }`
  - `scorePicks(picked: string[], flawIds: string[]): { hits: string[]; misses: string[]; falsePicks: string[] }`

- [ ] **Step 1: Write the failing test.** `scorePicks(['s2','s4'], ['s2','s5'])` gives `{hits:['s2'], misses:['s5'], falsePicks:['s4']}`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The create prompt plants 1–2 mistakes based on known misconceptions, chosen first from the user's memory for that node.
  - UI: a worked solution as clickable step cards, an explanation box, a Submit button. The reveal shows each flaw with a fix.
  - The mastery update uses the explanation verdict. Missed misconceptions call `addMemory`.
  - Enable the button in `NodePanel`.
- [ ] **Step 4: Run the tests (PASS) and do a real run on 2 nodes.**
- [ ] **Step 5: Commit** `feat: Find the Flaw`.

### Task 12: Mistake X-ray

**Files:**
- Create: `lib/ai/prompts/xray.ts`, `app/api/ai/xray/route.ts`, `components/features/XRay/*`, `lib/image.ts` + `lib/image.test.ts`

**Interfaces:**
- Produces:
  - `POST /api/ai/xray` (multipart: image, mapId?, nodeId?) → `{ transcription: string[]; brokenLine: number; misconception: string; explanation: string; practice: { prompt: string }[] }`
  - `prepareImage(file: File): Promise<{ base64: string; mediaType: 'image/jpeg'|'image/png'|'image/webp' }>` (in the browser, downscales the long edge to 1600 px)
  - `isSupportedImage(type: string): boolean`

- [ ] **Step 1: Write the failing test.** `isSupportedImage` is true for jpeg/png/webp and false for gif and heic. HEIC gets the message "Please use a JPG or PNG photo".
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Uses vision (`image` content block, base64).
  - UI: drop or take a photo (`capture="environment"`), the transcribed lines with the broken line highlighted, the misconception chip, 3 practice questions graded with `/api/ai/grade`.
  - Results feed memory.
  - Available from the top bar and from `NodePanel`.
- [ ] **Step 4: Run the tests (PASS) and verify on 3 real photos** of handwritten algebra with a known mistake. The broken line is correct in at least 2 of 3.
- [ ] **Step 5: Commit** `feat: Mistake X-ray`.

### Task 13: Teach-Back

**Files:**
- Create: `lib/ai/prompts/teachback.ts`, `app/api/ai/teachback/route.ts`, `components/features/TeachBack/{TeachBack,MicButton}.tsx`, `lib/speech.ts`

**Interfaces:**
- Produces:
  - `POST /api/ai/teachback { mapId, nodeId, turns: { role:'student'|'classmate'; text: string }[], finish?: boolean }`
    - → `{ reply: string }`, or with `finish` → `{ report: { good: string[]; skipped: string[]; wrong: { claim: string; fix: string; page?: number }[]; verdict: Verdict } }`
  - `useSpeechToText(): { supported: boolean; listening: boolean; start(); stop(); transcript: string }` (Web Speech API, `lang` from `useLang`)

- [ ] **Step 1: Implement.**
  - The classmate asks 2–4 follow-ups, then the UI offers **Finish**.
  - The mic button is hidden when `supported` is false.
  - The report updates mastery and memory.
- [ ] **Step 2: Verify in the browser** (Chrome). A full typed conversation gives a report; the mic fills the textbox; Firefox shows no mic button and no error.
- [ ] **Step 3: Commit** `feat: Teach-Back with speech input`.

### Task 14: Exit-Ticket Triage (teacher mode)

**Files:**
- Create: `lib/ai/prompts/triage.ts`, `app/api/ai/triage/route.ts`, `app/app/teacher/page.tsx`, `components/features/Triage/*`, `lib/triage.ts` + `lib/triage.test.ts`, `public/demo/class-answers.txt` (15 made-up answers)

**Interfaces:**
- Produces:
  - `parseAnswers(raw: string): { label: string; text: string }[]` (one per non-empty line or block, labelled `Student 1..N`, any `Name:` prefix removed)
  - `POST /api/ai/triage { mapId, nodeId, question, answers }` → `{ groups: { misconception: string; students: string[]; reteach: string; check: string }[]; correct: string[] }`
  - `classHeat(groups, total): number` (share of students not in `correct`)

- [ ] **Step 1: Write the failing tests.**
  - `parseAnswers('Asha: 2x\n\nRavi: x^2\n')` gives 2 items labelled Student 1 and 2, with text `2x` and `x^2` (names removed).
  - `classHeat` with 9 incorrect out of 15 gives 0.6.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the teacher page.
  - Pick a map and node, enter the question, paste answers or upload photos (photos are transcribed by vision first).
  - Results are cards per group. Map nodes in teacher view are tinted by `classHeat`.
  - Results are saved to `class_answers`.
- [ ] **Step 4: Run the tests (PASS) and do a real run** with `class-answers.txt`. Groups are sensible and no names appear anywhere in the output.
- [ ] **Step 5: Commit** `feat: Exit-Ticket Triage teacher mode`.

### Task 15 (stretch): Plan my revision, Hindi AI replies, settings

**Files:**
- Create: `lib/planner/revision.ts` + test, `app/api/ai/plan/route.ts`, `app/app/settings/page.tsx`

**Interfaces:**
- Produces:
  - `spreadTasks(topics: {id,title,weight}[], fromISO, examISO, perDayMax = 3): { date: string; topicId: string }[]`
    - Heavier (weaker) topics come first. No dates on or after the exam day.
  - Settings: language, dyslexia font (Atkinson Hyperlegible), text size, reduce motion, explanation level (school/college), upgrade guest, sign out, delete account.
  - `lang` and `level` are passed to every AI prompt.

- [ ] **Step 1: Write the failing test.** 5 topics between 15 and 18 Dec with `perDayMax` 2 → dates are only 15/16/17 and the heaviest topic is on the 15th.
- [ ] **Step 2: Implement it, run the tests (PASS) and verify:** "Plan my revision" shows a preview → confirm → to-dos appear in the planner; Hindi gives Hindi AI replies.
- [ ] **Step 3: Commit** `feat: revision planner, settings and Hindi AI`.

### Task 16: Final check, README, submission

**Files:**
- Create: `README.md` (problem, who it helps, features, architecture diagram, setup, models and APIs used, honest note on AI coding tools used, OpenStax credits)
- Create: `docs/DEVPOST.md` (the write-up draft)

- [ ] **Step 1: Load `superpowers:verification-before-completion` and test the whole journey on the live URL.**
  1. landing → guest
  2. add subject → upload PDF → map
  3. Root Cause → memory
  4. Find the Flaw, X-ray, Teach-Back
  5. planner exam + to-do
  6. publish → copy from a second browser
  7. teacher triage

  Fix anything broken before polishing.
- [ ] **Step 2: Polish pass** with `design-taste-frontend`'s finish check at 1440 and 375 px; axe/Lighthouse accessibility ≥ 95; `npm run build` clean; `npx vitest run` all pass.
- [ ] **Step 3: Write the README and Devpost write-up.** The video script follows `IDEAS.md` § Tactics.
- [ ] **Step 4: Commit and push** `docs: README and submission write-up`.
- [ ] **Step 5: Submission checklist (the user does this):** video ≤ 3 min uploaded, Devpost form, Ryze Submission ID pasted, **Best AI in Education** opt-in ticked, submitted before 12:00 IST Fri 18 Dec.

---

## v3 amendments (agreed 15 Dec). These override the tasks above where they differ.

**New execution order:** 1 ✓ → 2 → 3 → 4 (basic: to-dos, calendar, exams, dashboard; no revision AI) → 5 → 6 → **7v2** → **7b** → **8v** (learning loop = tasks 11, 12, 13 wired together) → **9r** (retention) → **10p** (pilot) → 8 (landing) → 10 (memory page) → 9 (sharing, if time) → 16.
**Removed:** Task 14 (Triage), Task 15 (stretch).

### Task 7v2: Root Cause adaptive engine (replaces Task 7's engine)
**Files:** `lib/rootcause/engine.ts` + `engine.test.ts`. Routes and UI as in Task 7, plus a `ConfidencePicker`.

**Interfaces:**
- `type Confidence = 'sure'|'unsure'|'guess'`
- `type Grade = 'correct'|'partial'|'wrong'`
- `type NodeResult = 'understood'|'shaky'|'gap'`
- `interface RCState { target: string; stack: string[]; results: Record<string, NodeResult>; pendingFollowUp: string | null; confidentMisconceptions: string[]; tested: number; questions: number; done: boolean; root: string | null }`
- `startRun(graph, targetId, opts: { knownGreen: Set<string>; maxNodes?: number /*8*/ }): RCState`
- `nextStep(state): { nodeId: string; followUp: boolean } | null`
- `recordAnswer(state, graph, nodeId, a: { grade: Grade; confidence: Confidence; repeatMisconception: boolean }, opts): RCState`
  - Implements the table in spec § Root Cause v2. A follow-up answer resolves `pendingFollowUp`.
- `findRoot(state, graph): string | null`: lowest gap whose prerequisites are all understood or in `knownGreen`. If none, the lowest shaky. "Lowest" = smallest `depths()` value; tiebreak by visit order.

**Tests** (fixture `fractions → slope → derivative → chainRule`, `algebra → derivative`; depths fractions 0, algebra 0, slope 1, derivative 2, chain 3):
1. chain wrong + follow-up wrong; derivative wrong + follow-up wrong; slope wrong + follow-up wrong; fractions correct sure; algebra correct sure → `root === 'slope'`, `results.slope === 'gap'`.
2. chain correct + guess → treated as partial, so a follow-up is asked: `nextStep` returns `{nodeId:'chainRule', followUp:true}`.
3. chain wrong, then the follow-up is correct → `results.chainRule === 'shaky'`, done, `root === 'chainRule'` (no gap, lowest shaky).
4. wrong with `repeatMisconception: true` → no follow-up, immediately a gap.
5. wrong + sure → the node id appears in `confidentMisconceptions`.
6. `knownGreen` containing fractions → fractions is never returned by `nextStep`.
7. A 12-deep chain, all wrong with follow-ups wrong → stops at `tested === 8`.

### Task 7b: Unlock view and recovery path
**Files:** `lib/graph/unlock.ts` + `unlock.test.ts`, `components/map/BeforeAfterToggle.tsx`, `components/features/RootCause/RecoveryPath.tsx`

**Interfaces:**
- `dependentsOf(graph, id): string[]`: all transitive dependents (follows links source→target).
- `unlocks(graph, rootId, mastery: Record<string, Mastery>): string[]`: dependents that aren't green, sorted by depth.
- `recoveryPath(graph, rootId, targetId): string[]`: the shortest dependent chain from root to target, inclusive. `[rootId]` if they're equal; `[]` if unreachable.
- `estimateMinutes(path: string[], mastery): number`: gap or untested 12, amber 6, green 0.

**Tests:**
- `dependentsOf(fixture,'fractions')` = {slope, derivative, chainRule}.
- `unlocks` excludes green nodes.
- `recoveryPath(fixture,'fractions','chainRule')` = `['fractions','slope','derivative','chainRule']`.
- An unreachable target gives `[]`.
- `estimateMinutes(['slope','derivative'], {slope:'gap', derivative:'amber'})` = 18.

### Task 8v: Connected learning flow
Build Tasks 11 (Find the Flaw), 12 (X-ray) and 13 (Teach-Back) as specified, then wire them:
- **`lib/flow.ts` + `flow.test.ts`:** `nextStepAfter(event: FlowEvent): FlowStep`, where
  - `FlowEvent` = `{kind:'xray', nodeId}` | `{kind:'rootcause', root}` | `{kind:'lesson', nodeId}` | `{kind:'teachback', nodeId, verdict}` | `{kind:'flaw', nodeId, passed}`
  - `FlowStep` = `{feature:'rootcause'|'lesson'|'teachback'|'flaw'|'review-scheduled', nodeId}`
- **Tests:**
  - xray → rootcause on the same node
  - rootcause → lesson on the root
  - lesson → teachback
  - teachback correct → flaw; teachback partial or wrong → lesson
  - flaw passed → review-scheduled; flaw not passed → lesson
- **UI:** `components/features/NextStepBar.tsx` shows the one primary "Next step" button after each feature result.

### Task 9r: Retention reviews
**Schema:** `alter table mastery add review_due timestamptz, add review_step int not null default 0`.
**Files:** `lib/retention.ts` + `retention.test.ts`, `components/dashboard/ReviewsDue.tsx`, `app/api/ai/review/route.ts` (one question per node, cached 24 h)

**Interfaces:**
- `INTERVALS = [1,3,7,14]`
- `scheduleOnGreen(now): { review_step: 0; review_due: ISO }` (+1 day)
- `afterReview(prev:{review_step:number}, ok: boolean, now): { state: Mastery; review_step: number; review_due: ISO }`
  - ok → step+1 and due = now + INTERVALS[min(step+1, 3)] days, state green
  - not ok → step 0, due = now + 1 day, state amber
- `dueReviews(rows, now): rows` with `review_due <= now`

**Tests:** step 0 ok → step 1, due +3 d; step 3 ok → stays at the 14 d interval; a fail → amber, step 0, +1 d; due filtering.

**UI:**
- Dashboard "Quick checks due"; each one opens a one-question check with a confidence tap. Guessing counts as not ok.
- A "Load demo reviews" button, labelled as demo, in Settings.

### Task 10p: Pilot mode
**Schema:**
- `pilots(id, user_id owner, map_id, title, code text unique, test_a jsonb, test_b jsonb, status text check in ('draft','open','closed'))`
- `pilot_runs(id, pilot_id, participant_label text, user_id (participant guest), pre jsonb, post jsonb, root_node text, root_name text, confident_misconceptions jsonb, feedback jsonb, created_at, completed_at)`
- Row-level security: the owner can do everything on `pilots`; participants have no direct access, and all participant writes go through server actions using the admin client after checking the pilot code and run ownership.

**Files:** `lib/pilot.ts` + `pilot.test.ts`, `app/app/pilot/page.tsx` (organiser: create, edit tests, results), `app/pilot/[code]/page.tsx` (participant flow), `app/api/ai/pilot-tests/route.ts`

**Interfaces:**
- `type MCQ = { id: string; nodeId: string; prompt: string; options: string[]; answer: number }`
- `scoreTest(test: MCQ[], picks: Record<string, number>): { correct: number; total: number; pct: number }`
- `nextLabel(existing: string[]): string` (P1, P2, …)
- `pilotSummary(runs): { n: number; completed: number; avgPre: number; avgPost: number; avgChange: number; improved: number; same: number; worse: number }`
- `toCSV(runs): string`
- `weakestNode(test, picks): string`: the node with the most wrong answers; tiebreak by lowest depth.

**Tests:**
- `scoreTest` with 4/6 correct gives 67%.
- `nextLabel(['P1','P2'])` gives `'P3'`.
- `pilotSummary` counts improved, same and worse correctly, including a run with no post-test (counted as not completed and left out of the averages).
- `toCSV` escapes quotes and commas.

**Participant flow:**
consent → pre-test A → Root Cause starting at `weakestNode` → lesson → Teach-Back → post-test B → feedback → thank-you. The map is copied into the guest account with Task 9's `copyStack`-style copy, here `copyMapForUser(mapId, userId)` on the server.
