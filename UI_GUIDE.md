# EduQuest UI Guide

The design system for EduQuest. Everything visual on a rebuilt screen comes from this
document, the tokens in `app/styles/tokens.css`, and the components in `components/ui/`.

- **Visual reference:** `docs/design-reference.jpg` (10-screen collage). Colours and shapes
  below were checked against it.
- **Living styleguide:** run the app and open **`/styleguide`** — every token, component and
  art placeholder is rendered there at 390 / 820 / 1440 px.
- **Art:** `docs/ART_ASSETS.md` lists every illustration, its size, its prompt and where it is used.

> Feeling: a bright storybook adventure. Wooden signs, parchment quiz cards, chunky toy-like
> buttons, friendly rounded type. Never a dashboard, never an admin panel.

---

## 1. How styles are organised

`app/globals.css` is an **index only** — it contains no component rules:

```
app/globals.css
├─ @import "tailwindcss"
├─ styles/tokens.css        design tokens (the only place raw values live)
├─ styles/base.css          reset, body type, focus ring, .sr-only, .spin, reduced motion
├─ styles/ui/*.css          one file per shared component (art, game-button, wood-sign, …)
├─ styles/legacy/*.css      old shared layers — still used by screens awaiting Phase 3
└─ styles/screens/*.css     old per-screen CSS — deleted screen by screen in Phase 3
```

Rules:

1. **One component, one CSS file.** `components/ui/WoodSign.jsx` ↔ `app/styles/ui/wood-sign.css`,
   classes prefixed `ui-`. Never add a component rule to `globals.css`.
2. **No raw hex, px or font names in component CSS.** Use tokens (`var(--blue-500)`,
   `var(--space-4)`, `var(--text-title)`). If a value is missing, add a token first.
3. **Screen CSS** goes in `app/styles/screens/<screen>.css`, prefixed with the screen name
   (`quiz-`, `dash-`, …). When a screen is rebuilt on `components/ui`, delete its legacy file
   and its `@import`.
4. Tailwind utilities are available for one-off layout inside screens, but anything reused
   belongs in a component + its CSS file.
5. `styles/legacy/animations.css` and `styles/legacy/responsive.css` must stay the last imports
   until the legacy screens are gone.

---

## 2. Colour

All values live in `app/styles/tokens.css`. Components use the **semantic** names
(`--color-action`, `--color-science`, `--surface-card`) — never a raw hex, never a brand step
like `--blue-500` directly unless you are inside `tokens.css`.

| Role | Token | Hex | Used for |
| --- | --- | --- | --- |
| Navy | `--navy-800` | `#191850` | Sidebar, headings, body ink |
| Blue — action | `--blue-500` | `#2F7BF0` | Main buttons, links, focus ring |
| Green — Science | `--green-500` | `#1FA94A` | Science world, correct answer, Next |
| Purple — Math | `--purple-600` | `#5B3FC4` | Math world, reward banner |
| Gold — reward | `--gold-500` | `#FFC83D` | Stars, coins, level, trophy plaque |
| Wood — signs | `--wood-500` | `#8A5229` | Wooden title signs |
| Parchment — quiz | `--parchment-200` | `#FBE8BB` | Quiz panel surface |
| Page | `--page` | `#F3F5FD` | App background |
| Ink soft | `--ink-soft` | `#4B4A75` | Secondary text (AA on white and on parchment) |
| Line | `--line` | `#E2E6F4` | Hairlines, card borders |
| Danger | `--red-500` | `#E5484D` | Wrong answer, leave/delete actions |

Each brand colour also has `-700` (pressed edge), `-600` (button bottom edge), `-400` (hover)
and `-100` (soft tint). Semantic pairs such as `--color-action` / `--color-action-edge` and
`--surface-success` / `--surface-danger` keep meaning in one place.

**Never colour alone.** Correct = green **+ tick**, wrong = red **+ cross**, locked = grey
**+ padlock + "Finish Stage N" hint**. Every state has an icon or text.

---

## 3. Typography

| | Font | Where |
| --- | --- | --- |
| Display | **Fredoka** (`--font-display`) | Titles, buttons, numbers, map labels, sign text |
| Body | **Nunito** (`--font-body`) | Paragraphs, hints, inputs, answers |

| Token | Size | Use |
| --- | --- | --- |
| `--text-hero` | 40 → 64 px | Login / landing headline |
| `--text-display` | 40 px | Screen titles |
| `--text-title-lg` | 30 px | Section titles |
| `--text-title` | 24 px | Card titles |
| `--text-title-sm` | 20 px | Small card titles, modal titles |
| `--text-question` | 22 → 30 px | **Quiz questions — never below 22 px** |
| `--text-body-lg` | 18 px | Lead paragraphs, big button labels |
| `--text-body` | 16 px | **Reading text — never below 16 px** |
| `--text-caption` | 14 px | Small labels only (stage counts, helper text) |

Headings and numbers are `font-weight: 600–700`, tight leading (`--leading-tight`); body text
uses `--leading-body` (1.55). Words are short and warm: "Play now", "Next", "Choose adventure",
"Finish Stage 2 to open this one."

---

## 4. Shape, depth, spacing

- **Cards:** `--radius-card` (16 px), white surface, `--shadow-card`.
- **Panels / modals / big frames:** `--radius-lg` (24 px); pills: `--radius-pill`.
- **Buttons:** darker bottom edge (`--btn-edge: 5px`) drawn as a solid `box-shadow: 0 5px 0
  var(--color-*-edge)`; on `:active` the button moves down 3 px and the edge shrinks to
  `--btn-edge-press` (2 px). It feels like a chunky toy key.
- **Spacing:** `--space-1 … --space-16` (4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64 px).
  Screen gutters: 16 px phone, 24 px tablet, 32 px desktop. Section gap: 24–32 px.
- **Touch targets:** `--touch-min: 48px`. Every button, nav item, answer option, map node and
  icon button is at least 48 × 48 px — on every screen size, including `size="sm"`.
- **Layout sizes:** `--sidebar-w: 248px`, `--topbar-h: 68px`, `--bottom-nav-h: 68px`,
  `--page-max: 1240px`.
- **Motion:** `--dur-fast: 140ms`, `--dur-base: 220ms`, `--dur-slow: 420ms`, eases
  `--ease-out` / `--ease-spring`. Motion is feedback (press, pulse, pop-in), never decoration.
  `base.css` disables animation and transition under `prefers-reduced-motion: reduce`.
- **Layers:** sidebar 40, topbar 30, bottom nav 45, modal 80, toast 90.

---

## 5. Components

Import from `@/components/ui/<Name>`. Every component accepts `className` for layout nudges.
Icons are Lucide React elements passed as props; they are always `aria-hidden` and paired with
a text label.

### `Art`
The **only** way an illustration enters the UI.

```jsx
<Art name="loginScene" fill sizes="100vw" preload />   // background scene
<Art name="boyExplorer" fit="contain" className="hero-boy" />  // cut-out, sized by CSS
```

| Prop | Default | Notes |
| --- | --- | --- |
| `name` | — | Key from `lib/art.js` (`boyExplorer`, `mapScienceForest`, `avatarFox`, …) |
| `fit` | `"cover"` | `"cover"` fills its box and crops; `"contain"` letterboxes (cut-outs, avatars) |
| `fill` | `false` | `true` → absolutely fills the nearest positioned parent |
| `sizes` | `"100vw"` | Passed to `next/image` |
| `preload` | `false` | LCP image only (login scene, first map background) |
| `alt` | asset alt | Pass `alt=""` when a heading beside it already says the same thing |

Renders the labelled placeholder from `public/art/placeholders/<id>.svg` until the asset's
`status` in `lib/art.js` is `"ready"`, then renders `/art/<id>.webp` through `next/image`.

### `Logo`
`<Logo href="/" size="sm|md|lg" />` — the art-driven EduQuest lockup. Pass `href={null}`
inside the sidebar or any non-link context.

### `GameButton`
```jsx
<GameButton variant="primary" size="lg" iconRight={<ArrowRight size={20} />}>Play now</GameButton>
<GameButton variant="success" href="/games">Next</GameButton>
```

| Prop | Values |
| --- | --- |
| `variant` | `primary` (blue) · `success` (green) · `purple` · `gold` · `white` · `navy` · `danger` · `ghost` |
| `size` | `sm` (48 px) · `md` (48 px) · `lg` (56 px) · `xl` (64 px) |
| `shape` | `rounded` · `pill` |
| `icon`, `iconRight` | Lucide element before / after the label |
| `href` | Renders a `Link` (unless `disabled`) |
| `full` | Stretch to container width — phone form actions |
| `disabled`, `type`, `...rest` | Passed through (`onClick`, `aria-*`, `form`) |

**One `primary` button per screen** — the one thing the child should do next.

### `StatPill`
Compact counter for the top bar: `<StatPill icon={<Star />} value="Lv. 3" tone="gold" />`.
`tone`: `gold` · `blue` · `green` · `purple` · `white` · `navy`. `href` makes it a link;
`label` adds a word after the value (`120 Coins`); `iconLabel` is the screen-reader name of the icon.

### `StatCard`
Dashboard number tile: `<StatCard icon={<Zap />} label="XP" value="250 / 500" progress={50}
progressLabel="250 / 500 XP to Level 4" tone="green" />`.
`tone`: `blue` · `gold` · `green` · `purple` · `navy`. `progress` is 0–100; the bar is paired
with `progressLabel` text so the number is never colour-only.

### `WorldCard`
The two game cards. `theme`: `forest` (green CTA) · `kingdom` (blue CTA).

- `variant="dashboard"` — art on top (16:10), white body with title, blurb, progress bar and a
  full-width "Play Now" button. Used on the dashboard.
- `variant="adventure"` — art fills the card, dark gradient at the bottom, title + blurb +
  "Play" button over it, optional `stars` / `totalStars` chip in the top-right. Used on
  **Choose Your Adventure**.

### `WoodSign`
Painted title plank for screen titles: `<WoodSign title="Choose Your Adventure!"
subtitle="Pick a game to start your learning journey!" size="lg" />`.
`variant`: `wood` · `trophy` (gold plaque for the leaderboard, `icon={<Art name="trophy" …/>}`).
`size`: `sm` · `md` · `lg`. It is a heading (`<h1>`/`<h2>`), never a button.

### `ParchmentPanel`
The quiz surface: `<ParchmentPanel tone="parchment" padding="lg">…</ParchmentPanel>`.
`tone`: `parchment` (cream) · `paper` (white). `padding`: `none` · `sm` · `md` · `lg`.
`as` changes the element (`section`, `div`, `article`).

### `MapNode`
One stage on an adventure map.

| Prop | Notes |
| --- | --- |
| `number`, `title` | Shown inside the node and on its label |
| `status` | `done` (green + tick + stars) · `current` (blue, pulsing gold ring, "Play now") · `locked` (grey + padlock, not clickable) |
| `stars`, `maxStars` | Filled / empty stars under a `done` node |
| `hint` | Locked: how to unlock — "Finish Stage 2 to open this one." Current: "Play now" |
| `href` / `onClick` | Only used for `done` and `current`; locked nodes ignore them |
| `size` | `md` · `lg` |

### `AnswerOption`
One quiz answer: `<AnswerOption letter="B" state="right" onClick={…}>Root</AnswerOption>`.
`state`: `idle` · `chosen` · `right` (tick) · `wrong` (cross) · `dimmed` (others after
answering). The letter badge, radio/tick/cross mark and an `.sr-only` state word mean the
answer never relies on colour. Wrong answers stay gentle: the right answer is marked, a
one-line reason appears, and the child moves on.

### `Sidebar`
Navy rail for desktop and tablet landscape (hidden under 1024 px, where `BottomNav` takes over).
`items`: `[{ href, label, icon, active, badge }]`; `header` (logo), `footer` (log out / account).
Active item gets the gold edge marker and soft highlight.

### `BottomNav`
Fixed phone tab bar. `items`: `[{ href, label, shortLabel?, icon, active }]` (3–5 items).
`shortLabel` is shown on phones ("Ranks" for "Leaderboard") while `label` stays the accessible
name. `static` renders it inline for previews. Add `padding-bottom: calc(var(--bottom-nav-h) +
env(safe-area-inset-bottom))` to the page content above it.

### `Modal`
Client component: `<Modal open onClose title size="sm|md|lg" tone="paper|parchment" icon
footer={…}>`. Escape, backdrop click and the ✕ all dismiss it; focus is trapped inside and
restored on close; on phones it rises as a bottom sheet. Footer order: secondary/destructive
on the left, the safe **primary** action on the right ("Stay and play" is primary, "Leave
quest" is danger).

### `EmptyState`
Friendly dead-end replacement: `<EmptyState art="owlGuide" title="No quests here yet"
message="Pick an adventure to start your first quest." action={<GameButton … />} />`.
Pass `art` (key) or `icon`; `tone`: `default` · `forest` · `kingdom`. Always give the child
one clear next step.

---

## 6. Child-friendly rules (check every screen against these)

1. **One obvious main button.** It is the biggest, brightest thing on the screen; everything
   else is secondary or a ghost.
2. **48 px minimum** for every tap target, including icon buttons and close buttons.
3. **Icons always sit next to a word.** No icon-only actions except the modal close (with
   `aria-label`).
4. **Never colour alone.** Tick / cross, padlock, star count, "Best: 2 stars", "Level 3".
5. **Short, kind words.** "Play now", "Next", "Try again", "Pick a game". No jargon, no error
   codes.
6. **Wrong answers are gentle.** Show the right answer with a tick, one short line saying why,
   and a way forward — never a red screen or a buzzer.
7. **Locked levels explain the unlock.** "Finish Stage 2 to open this one." Always visible
   under a locked node.
8. **Sound can be muted** from Settings and the quiz HUD, and the choice is remembered.
9. **Motion respects `prefers-reduced-motion`** — pulses and pops become static.
10. **Focus is always visible** (2 px `--color-focus` ring, gold on dark surfaces).
11. **Errors say what to do next.** "That email is already used. Log in instead?" — not
    "Invalid credentials".
12. **No sideways scrolling** at 390, 820 or 1440 px. Long words wrap; tables scroll inside
    their own card.
13. **Text over art sits on a solid or gradient scrim** so it keeps 4.5:1 contrast.

---

## 7. Art policy

- Illustrations come from `Art` only. No emoji as art, no CSS-gradient "illustrations", no
  hand-drawn SVG substitutes, and **never crop art out of the reference image**.
- Until generated art is delivered, the labelled placeholders are the honest stand-in. They
  must stay clearly labelled; never restyle them to look finished.
- To ship real art: drop `public/art/<id>.webp` and add `<id>` to `READY_IDS` in
  `lib/art.js` — the asset's status flips to `"ready"` automatically. Check `/styleguide` →
  Art assets. Sizes, prompts and usage are in `docs/ART_ASSETS.md`.

---

## 8. Rebuilding a screen (Phase 3 checklist)

1. Read the matching panel in `docs/design-reference.jpg` and the current screen code.
2. Rebuild the markup with `components/ui` pieces and a new `app/styles/screens/<screen>.css`
   (or none, if Tailwind utilities + components cover it).
3. Delete the screen's legacy CSS file and its `@import` from `globals.css`; remove the old
   component's classes when nothing else uses them.
4. All data comes from the existing API — no mock rows, no placeholder numbers.
5. Check `/styleguide` still matches, then `npm run build` and screenshot the screen at 390,
   820 and 1440 px. No sideways scroll, no console errors, touch targets ≥ 48 px.
