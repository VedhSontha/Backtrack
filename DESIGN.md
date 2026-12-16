# Backtrack design system

Read this before changing any screen. Backtrack is a calm field notebook for students: beige paper, near-black ink, mint for the one action on a screen, indigo for emphasis. It should look hand-made and quiet, never like a generic AI-built app. Values here match `app/globals.css`; if they ever differ, the code wins and this file gets fixed.

## Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#efe5d3` | Main background (beige is the main colour) |
| `--sand` | `#e7d9bf` | Hero bands, headers, footer |
| `--card` | `#f6eddd` | Cards and panels |
| `--paper-2` | `#e5d8c1` | Tracks, soft buttons, quiet fills |
| `--line` | `#d5c5a8` | Hairline borders |
| `--ink` | `#231c24` | Text and dark fills |
| `--ink-2` | `#4c4048` | Secondary text |
| `--muted` | `#5c5055` | Quiet text (passes 4.5:1 on paper) |
| `--night` | `#1d1820` | The 3D map window: the only dark surface |
| `--mint` | `#6fe3b4` | The action colour: primary buttons, active states. One primary button per screen |
| `--mint-dark` | `#2f9c72` | Mint on light backgrounds where contrast matters |
| `--indigo` / `--indigo-soft` | `#4349b8` / `#a3a8f5` | Accent and emphasis; the headline's extrusion |
| Mastery | not tested `#9a8f9c`, understood `#6cbf57`, shaky `#e0a434`, gap `#c0435f` | Never alarm red. "Understood" is grass green so it never reads as the mint button |

Never use purple as a main colour. No gradients on buttons or cards. Text must pass 4.5:1 (3:1 for large text); check faded text and the map labels too.

## Type

- Display: **Bricolage Grotesque** 800, tight tracking, for headlines only.
- Body: **Manrope**.
- Hindi: **Noto Sans Devanagari** in every stack, with more line height and no negative letter-spacing.
- Readable-font option: **Atkinson Hyperlegible** (Settings).
- Fonts are self-hosted. Sentence case everywhere.

## Shape and space

- Cards: radius 18 px (`--radius`), quiet hairline border, small shadow. Taped "print cards" (`.print-card`) only for key results.
- Buttons (`.btn`): rounded rectangles, radius 12 px, at least 48 px tall (44 px for `.btn-sm`). Chips: radius 8 px. **No pill buttons.**
- Every tap target is at least 44 × 44 px.
- The two-column map page puts the concept panel beside the map from 1280 px; below that it opens as a bottom sheet.

## Components to reuse

| Need | Use |
|---|---|
| Primary / secondary / quiet button | `.btn-primary` (mint), `.btn-ghost`, `.btn-soft` |
| Two to four options | `components/ui/Segmented.tsx` (sliding highlight; the leading edge moves first) |
| On/off setting | `<input type="checkbox" role="switch" class="switch">` |
| A delete that can't be undone | `components/ui/HoldButton.tsx` (1.5 s hold, drains back if released) |
| Icon that changes state | `.icon-swap` + `.pop-icon` (crossfade with scale and blur) |
| Success on a check or to-do | `pulse()` from `components/ui/motion-client.ts` |
| Result reveal | `.reveal` (mask wipe from the top) |
| Concept map | `Map3D` (never `Map3DInner` directly: it holds the WebGL check and the list fallback) |

## Motion

- One easing curve: `--swift` (`cubic-bezier(0.23, 1, 0.32, 1)`). UI animations stay under 300 ms; dialogs and sheets may take up to 500 ms.
- Animate `transform` and `opacity` only, with named properties. **Never `transition-all`.**
- Buttons press to `scale(0.97)`. Hover effects only under `(hover: hover) and (pointer: fine)`. **No `hover:scale` on cards**, no looping pulses.
- The more often something is used, the less it animates. Keyboard actions don't animate.
- Popovers grow from their trigger; dialogs stay centred.
- Every movement respects reduced motion (the device setting and the in-app switch). Only progress that carries meaning, such as the hold-to-confirm fill, keeps its timing.

## The "less AI" rules

- No small all-caps "eyebrow" labels.
- No greeting headline ("Welcome back, …") on the dashboard.
- No pill buttons, no progress rings (use bars), no glassmorphism, no gradient text.
- No emoji as icons; use `lucide-react` at 16–20 px.
- No stock illustrations of people, and never real student names or photos (pilot participants are P1, P2, …).
- Kept on purpose: the extruded, tilted headline (the brand mark) and the dark map window (glowing colours need a dark ground).

## Words

- Plain second person: "You're nearly there with fractions", not "Fractions is nearly there". Never put a verb straight after a concept's name.
- Only a confirmed gap is called a "root cause". A slip or an unsure answer is named as such.
- Claim only what the student's own answers show. Never invent results or numbers; the pilot section reports every run, including the ones that didn't improve.
- Say AI can be wrong where AI output appears.

## Accessibility

- Skip link, visible focus rings (3 px, `#5b61f0`), native `<dialog>` for modals.
- No sideways scrolling at 320, 390 or 1280 px.
- The map has a full list view, used automatically without WebGL, with reduced motion, and for crowded maps on phones.
- English / Hindi through `t("English", "हिन्दी")` from `useLang()`.

## Checks before calling a screen done

1. `npx vitest run`, `npx tsc --noEmit`, `npx eslint app components lib`, `npx next build`.
2. Look at the screen at 320, 390 and 1280 px: no overflow, contrast passes, every target 44 px.
3. Try it with reduced motion on.
