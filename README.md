# EduQuest — Learn by Adventure 🦊

A kid-friendly learning platform where students in Grades 1–6 explore **Science Forest** and **Math Kingdom**, answer timed quiz questions, earn XP, coins, stars and badges, and climb the leaderboard. Teachers manage the question bank and follow class progress from a dedicated workspace.

Built with **Next.js 16 (App Router)** and **MongoDB Atlas (Mongoose)**, with a bright, responsive interface designed for children, parents, and teachers on phones, tablets, and desktops.   

---

## ✨ What's inside

### For students
- **Email + password accounts only** — no social login. Sign up with a name, grade, and one of 12 animal avatars.
- **Dashboard** with a personal "Keep Learning, Alex!" banner, next-quest shortcut, and Level / XP / Coins cards.
- **Two adventures, ten stages** — each game has five illustrated stages that unlock one by one.
- **Adventure map** — an illustrated trail of stage nodes (completed ✓, ready to play, locked 🔒) on desktop and tablet, and a friendly trail list on phones.
- **Timed quiz play** — 4 questions per quest, 30 seconds each, instant feedback with a short explanation, gentle sound effects (can be muted), and a leave-confirmation dialog.
- **Results screen** with stars, score, XP/coins earned, newly unlocked badges, and a "next stage" shortcut.
- **Leaderboard** with Students / Class tabs, a top-3 podium, and "your position" strip.
- **Progress Report** with an accuracy donut, recent activity feed, world progress, and badge collection.
- **Settings** for avatar, display name, password, and sound.

### For teachers
- **Teacher dashboard** with question bank totals, student counts, quests completed, average accuracy, and top explorers.
- **Manage Questions** — add, edit, and delete questions (4 options + correct answer + explanation + difficulty), search and filter by game/stage, with pagination.
- **Class Report** — every student's grade, level, XP, score, accuracy, and last-active time, with live search.

### Platform
- Custom **loading screens** and skeleton loaders, a custom illustrated **404 page**, and a friendly error boundary.
- Child-safe design: large touch targets, high-contrast text, reduced-motion support, no external trackers, no third-party scripts.
- Route protection through `proxy.js` (JWT verified before any protected page renders).
- Server-side grading and scoring — answers, XP, coins, and unlocks are never computed in the browser.
- Session cookies are `httpOnly`, `sameSite=lax`, and revoked on logout or password change.
- Rate limiting on login, signup, and password change.

---

## 🧰 Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, `cacheComponents`, `partialPrefetching`, Turbopack) |
| UI | React 19, hand-written CSS design system (Tailwind v4 is installed for utility use), `lucide-react` icons, Fredoka + Nunito via `next/font` |
| Database | MongoDB Atlas with Mongoose 9 |
| Auth | `bcryptjs` password hashing, `jose` HS256 JWT in an httpOnly cookie |
| Validation | Zod 4 |
| Tooling | Node.js ≥ 20.9, ESM |

---

## 🚀 Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the included `.env.example` to `.env.local` and fill in your values:

```bash
MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net"
MONGODB_DB="eduquest"
SESSION_SECRET="replace-with-a-long-random-string-at-least-32-chars"
DEMO_TEACHER_PASSWORD="choose-a-private-local-demo-password"
```

- `MONGODB_URI` — your MongoDB Atlas connection string.
- `MONGODB_DB` — database name (defaults to `eduquest`).
- `SESSION_SECRET` — any random string of **at least 32 characters** (for example `openssl rand -hex 48`). The app refuses to create sessions without it.
- `DEMO_TEACHER_PASSWORD` — optional, used only by `npm run seed` to set a password on seeded teacher demo accounts. Leave it unset for production seeding.

> `.env.local` is git-ignored. Never commit real credentials.

### 3. Seed the demo data

```bash
npm run seed
```

This creates (or refreshes) 3 teachers, 8 students, 40 questions across both worlds, and some recent activity so every screen has something to show. It is safe to run again at any time — demo users, their progress, and their attempts are reset to the seeded state. Custom questions you added as a teacher are kept.

### 4. Run the app

```bash
npm run dev      # development server → http://localhost:3000
npm run build    # production build
npm run start    # serve the production build → http://localhost:3000
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `alex@eduquest.app` | `Quest1234!` |
| Teacher | `teacher@eduquest.app` | Set `DEMO_TEACHER_PASSWORD` locally before seeding |

Other seeded students (`emma@eduquest.app`, `noah@eduquest.app`, ...) share the student password and populate the leaderboard. Seeded teacher accounts have no usable password unless `DEMO_TEACHER_PASSWORD` is set. Do not seed demo credentials into a real deployment.

### Guest mode

Children can play without an account: the start screen's **Play now** button creates a guest
(`isGuest: true`) with a friendly random nickname (e.g. "Happy Fox") and a random avatar, then
goes straight to Choose Your Adventure — one tap, no typing.

- Guest sessions last **180 days** and renew automatically while in use.
- Guests earn XP, coins, stars and badges like everyone else, but are **not listed on the
  leaderboard** and cannot reach teacher pages or APIs.
- **Save my progress** (top bar · Settings · once after the first finished quest) converts the
  same user record into a full account, so nothing is lost. Logging in while playing as a guest
  merges the guest into that account: best stars/score/unlock per stage, the **higher** XP and
  coins (never added), combined badges — and it is safe to run twice.
- A guest who taps Log out gets a warning ("Save my progress" is the main button); logging out
  anyway deletes the guest and their data.
- If signup or login fails, the guest session and progress stay untouched.

Two housekeeping commands:

```bash
npm run migrate:guest-index   # one-time: replaces the unique email index with a partial one
npm run guests:cleanup        # list guests inactive for 180 days (dry run)
npm run guests:cleanup:run    # actually delete them, with their progress/attempts
```

---

## 🎮 How scoring works

| Rule | Value |
| --- | --- |
| Questions per quest | 4 randomly picked from the stage pool |
| Time per question | 30 seconds |
| XP per correct answer | 10 |
| Coins per correct answer | 5 |
| Perfect quest bonus | +20 XP |
| Pass mark | 50% (2 of 4 correct) |
| Stars | 3 = 100%, 2 = 75%+, 1 = 50%+ |
| Level | 1 level per 500 XP |

Passing a stage unlocks the next one. Each question's 30-second limit is enforced by the server using server-recorded answer timestamps. A run expires after 2 hours (cleaned up automatically by a MongoDB TTL index). The first passing attempt for a stage earns XP, coins, and leaderboard score; failed attempts and replays of passed stages do not add rewards. Completion writes use a MongoDB transaction, so the database must support transactions (MongoDB Atlas or a replica set).

Badges are awarded for milestones such as a first quest, a perfect score, clearing a whole world, reaching level 5, and collecting 200 coins.

---

## 🗂 Project structure

```
app/
  page.js                    Login / Sign up landing page
  (app)/                     Authenticated shell (sidebar, topbar, mobile nav)
    dashboard/               Student dashboard or teacher dashboard (by role)
    games/                   Adventure hub and game detail (stage map)
    leaderboard/             Student and class leaderboards
    progress/                Student progress report or teacher class report
    settings/                Profile, password, sound
    teacher/questions/       Teacher question manager
  play/[slug]/[stage]/       Full-screen quiz player (outside the app shell)
  api/                       Route handlers (auth, games, leaderboard, teacher…)
  loading.js, error.js, not-found.js, icon.svg, manifest.js, robots.js
components/                  UI components (AppShell, QuizPlayer, StageMap, …)
lib/                         Game catalog & rules, models, auth, validation, helpers
scripts/seed.mjs             Demo data seeder
proxy.js                     Route protection (replaces middleware)
public/images/               Original illustrations (hero, worlds, 404 owl)
```

### API overview

| Method & path | Purpose |
| --- | --- |
| `POST /api/auth/guest` · `GET /api/auth/session` | Start/resume a guest session, recognise the current visitor |
| `POST /api/auth/signup` · `login` · `logout` | Account creation (also upgrades a guest), session start, session revocation |
| `GET/PATCH /api/me` · `POST /api/me/password` | Current user, profile edits, password change |
| `GET /api/dashboard` · `GET /api/progress` | Student home and report data |
| `GET /api/games` · `GET /api/games/[slug]` | Game catalog and stage map state |
| `POST /api/games/[slug]/start` · `answer` · `next` · `complete` | Quiz run lifecycle |
| `GET /api/leaderboard?scope=students\|class` | Student and class leaderboards |
| `GET /api/teacher/overview` · `reports` | Teacher dashboard and class report |
| `GET/POST /api/teacher/questions` · `PATCH/DELETE /api/teacher/questions/[id]` | Question bank management |
| `GET /api/health` | Health check (app + database) |

---

## 🔐 Security notes

- Passwords are hashed with bcrypt (cost 10) and never returned by any endpoint.
- The session JWT lives in an httpOnly cookie and is verified in `proxy.js` for every protected page.
- Each user document carries a `sessionVersion`; logging out or changing the password invalidates older cookies. A password change refreshes the cookie on the current device only.
- In production (`NODE_ENV=production`) the cookie is marked `Secure`, so serve the app over HTTPS.
- Students can only read and answer their own quiz runs; teacher endpoints require the `teacher` role.
- Guests have no email or password; `email` is unique only among real accounts via a **partial
  unique index** (`scripts/migrate-guest-index.mjs`). Auth and guest endpoints use MongoDB-backed rate limits shared between app instances.

---

## ☁️ Deployment

1. Push the repository to GitHub/GitLab.
2. Import it into Vercel (or any Node.js host that supports Next.js 16).
3. Add `MONGODB_URI`, `MONGODB_DB`, and `SESSION_SECRET` to the project's environment variables.
4. Apply the application setup and question data through your deployment process. If you run `npm run seed`, leave `DEMO_TEACHER_PASSWORD` unset in production.
5. In MongoDB Atlas → **Network Access**, allow your host's outbound IPs (or `0.0.0.0/0` for serverless platforms).

---

## Verification

Run `npm test` to execute the automated Node.js checks. They cover the server-side question deadline and one-time stage rewards. API and database flows need a configured MongoDB instance for integration testing.

---

## 🛠 Troubleshooting

- **"SESSION_SECRET must be set…"** — add a 32+ character `SESSION_SECRET` to `.env.local`.
- **Database connection errors** — check `MONGODB_URI`, your Atlas user's password, and Network Access rules.
- **No questions in a stage** — run `npm run seed`, or add questions from **Manage Questions** as a teacher.
- **Login works but the session does not stick over plain HTTP in production mode** — production cookies are `Secure`; use `npm run dev` locally or serve over HTTPS.
