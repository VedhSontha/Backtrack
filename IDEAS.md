# Ryze Hacks 2026: AI in Education ideas

Source: https://ryzehacks.devpost.com/ (Overview + Rules), read 15 Dec 2026.

## Hard facts

- **Deadline: Thu 17 Dec, 11:45 PM PST = Fri 18 Dec, 1:15 PM IST.** About 2.5 days left.
- Submit on Devpost with your **Ryze Submission ID** (RYZE-XXXXXX, from ryzeapp.org/hackathon). No ID = may not be judged.
- Required: description (problem + who it helps), **demo video up to 3 min** on YouTube/Vimeo showing it working, public repo or live demo link, list of tools/APIs/AI models used. Screenshots optional.
- Must be built during the event. AI coding tools allowed, but **say honestly how you used them**.
- No API keys in the repo.
- Track prize "Best AI in Education" is **opt-in**: tick it on submission.

## Rubric (100 marks)

| Criterion | Marks | Top band says |
|---|---|---|
| Innovation & Creativity | 20 | "highly original and clearly different from existing tools" (copying existing = 0-5) |
| Impact & Relevance | 25 | "clear, significant impact", could help many students |
| Technical Execution | 25 | "fully working, solid and well built" |
| Design & UX | 15 | polished, intuitive, **works for different kinds of learners** |
| Presentation & Demo | 15 | video + write-up clearly explain problem, solution, how it works |

Judges: mostly senior engineers (Microsoft, Dropbox, Oracle, Experian), plus an AI product manager, a Mozilla PM, a UC Santa Cruz researcher, and Ryze's co-founder and head of wellbeing.

**What this means:**
- The organisers' own examples (study buddy, AI tutor, flashcards/quiz from notes) are what most of the 624 participants will build. Those land in the "common idea, minor twists" band (6-11/20). Avoid them as the core idea.
- 50 of 100 marks are impact + "it really works". A narrow tool that works end to end beats a broad one that half works.
- Engineer judges will look for a real AI pipeline, not a chat box wrapped around one prompt.

---

## The ideas

### 1. Root Cause: finds the gap *behind* the gap ⭐ my pick

**Problem:** A student fails derivatives, so they re-study derivatives. But the real problem is three steps back (fractions, or what a slope means). Gaps compound, and no study app looks backwards.

**How it works:**
1. Student types what they're stuck on ("chain rule") or uploads a failed quiz.
2. AI builds a **prerequisite map** for that topic, shown as a graph.
3. It walks *backwards* with 1-2 quick diagnostic questions per node. Free-text answers are graded by the AI, so it judges understanding, not just right/wrong.
4. Nodes light green or red live. It stops at the **deepest red node: the root cause**.
5. It gives a 10-minute fix for that one node (explanation at the student's level + 3 practice questions), then climbs back up to re-test the original topic.

**Why it scores:**
- Innovation 16-19: tutors explain the topic you ask about; this one diagnoses *which* topic you should have asked about.
- Impact 21-25: every subject has prerequisite chains; "why don't I get this?" is universal. Tie it to mastery-learning research in the write-up.
- Demo 13-15: the graph going red, red, red, green and stopping on "fractions" is a strong 20-second moment. Story: "Aarav thought he was bad at calculus."
- Technical: structured LLM output (JSON graph), adaptive question loop, answer grading, graph rendering. Solid but doable in 2 days.

**Build scope (2 days):** Next.js + React Flow (or plain SVG) + one LLM API with JSON output. Hand-check the graph for one demo subject (algebra to calculus) so the demo is reliable; any other topic uses the AI-generated graph. Store progress in localStorage, no login.

**Stretch:** Hindi/English toggle for explanations (Design rubric rewards "different kinds of learners", and it blends in the Accessible track).

---

### 2. Find the Flaw: learn by catching the AI's mistakes

**Problem:** Students copy AI answers without checking them. Meanwhile, studying *wrong* worked examples and finding the error is a proven way to learn (the "erroneous examples" research).

**How it works:** Pick a topic or paste your notes. The AI writes a confident, plausible solution with **1-2 planted mistakes based on common misconceptions** for that topic. You hunt for the mistake and explain why it's wrong. The AI grades your explanation and keeps a "misconceptions you missed" list that drives the next round.

**Why it scores:** Very original (17-19). Teaches the subject *and* "don't trust AI blindly", which is a timely angle for the AI product manager and researcher judges. Simple, clean UI.
**Risk:** Less visual in a 3-minute video. Planted errors must be subtle but real, so the prompts need tuning.

---

### 3. Teach-Back: you teach, the AI plays the confused student

**Problem:** Re-reading feels like learning but isn't. Explaining is the real test (the Feynman technique / protégé effect).

**How it works:** You explain a topic by **voice**. The AI plays a curious, slightly confused classmate and asks the naive follow-ups that expose holes ("but why does it cancel?"). At the end you get a gap report: what you explained well, what you skipped, what you got wrong.

**Why it scores:** Fun demo, strong learning science. **Risk:** apps like this already exist, so expect 13-16 on innovation. Voice adds technical risk on a 2-day clock.

---

### 4. Mistake X-ray: photo of your wrong working, diagnosed

Snap your handwritten wrong maths solution. The AI finds **the exact line where your reasoning broke**, names the misconception ("you distributed the exponent over addition"), and gives 3 questions aimed at that misconception. Unlike Photomath, it explains *your* error rather than the right answer.
Innovation 14-16, high impact, needs a vision model. Good fallback if you want something smaller.

### 5. Exit-Ticket Triage (teacher side)

A teacher photographs 30 exit tickets. The AI **groups students by misconception** and drafts tomorrow's 5-minute re-teach for each group. One teacher's tool helps 30 students, which is a big impact story. Teacher tools are rare at student hackathons, so it's original. **Risk:** you need realistic sample data and the demo can't use real students.

---

## Rough scores (my estimate)

| Idea | Innov /20 | Impact /25 | Feasible in 2.5 days | Demo punch |
|---|---|---|---|---|
| 1. Root Cause | 17 | 23 | Yes | Very high |
| 2. Find the Flaw | 18 | 20 | Yes, easiest | Medium |
| 3. Teach-Back | 14 | 21 | Risky (voice) | High |
| 4. Mistake X-ray | 15 | 22 | Yes | High |
| 5. Exit-Ticket Triage | 16 | 22 | Medium | Medium |

Possible combo: Root Cause, with Find the Flaw as the final "prove you fixed it" check. Only add it if the core is done by Thursday morning.

## Tactics that apply to any idea

- **Video (15 marks):** 0:00-0:25 the student problem, with a real person and a real number (cite a source). 0:25-2:15 live demo on a topic **typed live**, so judges see it isn't hardcoded. 2:15-2:45 architecture diagram, one slide. 2:45-3:00 who it helps next.
- **Technical (25):** deploy it (Vercel + free .xyz domain from the sponsor). Handle the failure cases: empty input, off-topic input, AI timeout. A broken live link costs more than a missing feature.
- **Design (15):** large readable text, keyboard friendly, dyslexia-friendly font option, and a language toggle are cheap wins on "different kinds of learners".
- **Write-up:** say who it helps, how it works (pipeline), which models/APIs you used, and how you used AI coding tools (required).
- Tick the **Best AI in Education** opt-in. Remember the Ryze Submission ID.
