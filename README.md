# 🎟️ TicketTrail: Event Ticket Booking System

A full-stack app where people can find upcoming events (concerts, conferences, sports and theatre), book tickets and manage their bookings. Admins can create, edit and delete events and add seats.

Built as a **TDD kata**: the backend was developed test-first, and the commit history shows the Red → Green → Refactor cycle for every feature.

> **Live demo:** https://tickettrail.onrender.com (admin login: `admin@example.com` / `Admin@123`, or register a new user)
> Hosted on Render's free plan: the first visit after a quiet period can take up to a minute while the server wakes up.

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Design decisions](#design-decisions)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (logged in)**
- Register and log in (JWT token-based authentication)
- See all upcoming events, soonest first
- Search and filter by name, venue, category, date range and price range
- Book tickets: choose a quantity, and the **Book** button is disabled when an event is sold out or has started
- **My Bookings** page with booking status and a **Cancel** button on bookings that can still be cancelled

**Admins**
- Create, edit and delete events
- Add seats to an event

**UX**
- Responsive layout (mobile → desktop), colour-coded categories, "Only N left!" and "Sold out" badges, loading skeletons, clear success and error messages

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | SQLite (file-based, via Prisma ORM) |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` password hashing |
| Validation | Zod |
| Backend tests | Vitest + Supertest (real HTTP calls against a separate test database) |
| Frontend | React 19, TypeScript, React Router, Tailwind CSS 4, Vite |
| Frontend tests | Vitest + React Testing Library |
| CI | GitHub Actions: runs all tests and builds on every push |

## Project structure

```
event-booking/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # User, Event, Booking tables
│   │   └── seed.ts                # creates the admin user + sample events
│   ├── src/
│   │   ├── app.ts                 # builds the Express app (used by server + tests)
│   │   ├── server.ts              # starts the HTTP server
│   │   ├── config/env.ts          # reads environment variables
│   │   ├── db/prisma.ts           # shared database client
│   │   ├── errors/AppError.ts     # expected errors with an HTTP status
│   │   ├── middleware/            # authenticate, requireAdmin, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/              # register/login: routes → service, zod schemas, JWT
│   │   │   ├── events/            # event CRUD, search, add seats
│   │   │   └── bookings/          # book, my bookings, cancel
│   │   └── utils/                 # asyncHandler, parseId
│   └── test/                      # API tests (one file per module) + helpers
├── frontend/
│   └── src/
│       ├── api/                   # fetch wrapper, endpoint functions, types
│       ├── auth/                  # AuthContext (login state), RequireAuth guard
│       ├── components/            # EventCard, BookingControl, SearchFilters, …
│       ├── lib/                   # business rules for the UI, formatting
│       └── pages/                 # Auth, Events, My Bookings, Event form
├── docs/
│   ├── screenshots/
│   └── test-report/               # saved test output and coverage
├── prompts/                       # full AI chat history (see "My AI Usage")
├── render.yaml                    # one-click deployment on Render
└── .github/workflows/ci.yml
```

Each backend module follows the same pattern: **routes** handle HTTP only, **schemas** validate input, and the **service** holds the business logic and database access. Routes stay thin, and the rules live in one place.

## Getting started

### Prerequisites
- Node.js 20 or newer (developed on Node 24)
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # on Windows: copy .env.example .env
npx prisma db push          # creates the SQLite database from the schema
npm run db:seed             # creates the admin user and 5 sample events
npm run dev                 # API on http://localhost:4000
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

The Vite dev server forwards `/api` requests to the backend, so no extra configuration is needed locally. For a deployed frontend, set `VITE_API_URL` to the backend URL.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123` |
| User | Register a new account on the sign-up page | |

The admin credentials come from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. New sign-ups are always normal users, so nobody can make themselves an admin through the API.

### Environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLite file, e.g. `file:./dev.db` |
| `JWT_SECRET` | Secret for signing tokens (use a long random value in production) |
| `PORT` | API port (default 4000) |
| `CLIENT_URL` | Frontend origin allowed by CORS |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed script |

## Deployment

The app deploys as **one web service on [Render](https://render.com)** (free plan). In production, the Express API also serves the built React app (`FRONTEND_DIST`), so there is one URL and no CORS setup. Any path that is not under `/api` returns the React page, so refreshing on `/my-bookings` works.

All settings are in [`render.yaml`](render.yaml):

1. Sign in to Render with GitHub.
2. **New → Blueprint**, pick this repository, then **Apply**.
3. Render builds both apps, creates the SQLite database, seeds the admin and sample events, and starts the server. `JWT_SECRET` is generated automatically.

**Limits of the free plan:** the service sleeps after about 15 minutes without visits, so the first request can take up to a minute. There is no persistent disk, so the database is rebuilt from the seed data on every restart, and any bookings made in the demo disappear. For a real deployment I would use PostgreSQL (a one-line `provider` change in `schema.prisma`).

## API reference

All endpoints except register and login need an `Authorization: Bearer <token>` header. Errors always come back as `{ "error": "message" }`.

| Method | Endpoint | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | User | One event |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update any subset of an event's fields |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }`, books tickets |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }`, adds seats |
| GET | `/api/bookings/me` | User | The logged-in user's bookings (with event details) |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

**Event fields:** `id`, `code` (unique), `name`, `venue`, `category` (`concert` \| `conference` \| `sports` \| `theatre`), `startsAt` (ISO date-time), `price`, `seatsAvailable`.

**Status codes used:** `400` invalid input or rule broken, `401` not logged in, `403` not allowed (e.g. not an admin, not your booking), `404` not found, `409` duplicate event code.

## Business rules

Each rule is enforced on the backend and covered by tests in `backend/test/`:

| Rule | How it is enforced |
|---|---|
| **Unique event code** | Unique index in the database. Prisma's unique-constraint error becomes a `409` with a clear message on both create and update. Using the database as the guard means two admins saving at the same time cannot both succeed. |
| **Ticket count** | Zod requires a whole number of at least 1. The service rejects more than the seats available. Seats are unchanged on any error (tested). |
| **No past events** | Booking is rejected if `startsAt` has passed. Admins also cannot create events in the past. |
| **Booking record** | Stores user, event, tickets, `totalPrice` (price **at booking time** × tickets), `bookedAt` and `status` (`CONFIRMED`/`CANCELLED`). There is a test showing a later price change does not affect existing bookings. |
| **Cancellation** | Only the owner (`403` otherwise), only before the event starts, and only once. Cancelling sets the status to `CANCELLED` and returns the tickets to `seatsAvailable`. |

**Concurrency:** booking and cancelling each run in a single database transaction. The seat decrement uses a conditional update (`WHERE seatsAvailable >= tickets`), and cancellation only updates a booking that is still `CONFIRMED`. So two simultaneous requests cannot oversell the last seats or return the same seats twice.

## Testing

```bash
cd backend  && npm test              # 75 API tests
cd backend  && npm run test:coverage # with coverage report
cd frontend && npm test              # 10 UI tests
```

- **Backend:** 75 tests across auth, events, bookings and serving the frontend. They make real HTTP requests to the app (Supertest) against a separate SQLite test database (`prisma/test.db`), which is emptied before each test. **Coverage: ~97.6% of statements, 100% of functions.**
- **Frontend:** 10 tests for the booking and cancel rules and the `BookingControl` component (sold out, already started, too many tickets).

The full output, including the coverage table, is saved in [`docs/test-report/`](docs/test-report/).

```
Backend   Test Files 5 passed (5)   Tests 75 passed (75)
Frontend  Test Files 2 passed (2)   Tests 10 passed (10)
```

### TDD in the commit history

Each feature has a `test: … (RED)` commit with failing tests, then a `feat: … (GREEN)` commit that makes them pass, and `refactor:` commits where code was cleaned up with the tests still green. Run `git log --oneline` to follow the journey.

## Screenshots

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Upcoming events**<br>![Events](docs/screenshots/02-events.png) |
| **Booking confirmed**<br>![Booked](docs/screenshots/03-booked.png) | **Search & filters**<br>![Search](docs/screenshots/04-search.png) |
| **My Bookings (cancel)**<br>![My bookings](docs/screenshots/05-my-bookings.png) | **Admin view: edit, add seats, delete; sold-out card**<br>![Admin](docs/screenshots/07-admin-events.png) |
| **Admin: new event form**<br>![New event](docs/screenshots/08-admin-new-event.png) | **Duplicate event code error**<br>![Duplicate code](docs/screenshots/09-duplicate-code-error.png) |

**Mobile:**

<img src="docs/screenshots/06-mobile.png" alt="Mobile view" width="300" />

## Design decisions

- **SQLite + Prisma:** a real, file-based database with zero setup for reviewers. Because of Prisma, switching to PostgreSQL is a one-line change to the `provider` in `schema.prisma`.
- **Search returns upcoming events only:** search filters the same list that users can book from, so past events never show up.
- **Money:** prices are stored as numbers and totals are rounded to 2 decimal places. For a production system I would store amounts in paise (integers) to avoid floating-point issues.
- **Admins** are created by the seed script, never through public sign-up.
- **Deleting an event** also deletes its bookings (cascade). The UI asks for confirmation first.
- **Frontend rules mirror the backend** (`frontend/src/lib/eventRules.ts`), so buttons are disabled before the user clicks. The backend is still the source of truth.

### Possible improvements
- Pagination for the events list
- Refresh tokens and logout on token expiry
- PostgreSQL for production, plus end-to-end browser tests

## My AI Usage

### Tools used
- **Claude Code** (Anthropic, model Claude Opus 5.5), running inside VS Code as a coding agent that can read and write files and run commands in my project.

### How I used it
- **Understanding the task:** I first asked Claude to explain the assessment and the hiring process in simple English, and to make a step-by-step plan.
- **Choosing the stack:** my background is mostly Java, which isn't one of the allowed backend options. I asked Claude to choose the easiest option for me. It suggested Node.js + TypeScript, because TypeScript feels close to Java and the frontend uses the same language.
- **Test-first development:** for every backend feature, Claude wrote the failing tests first. We ran them to confirm they were red, committed them, then wrote the implementation, ran the tests again until green, and committed again. This is how the RED/GREEN/REFACTOR commits were produced.
- **Code generation:** Claude generated most of the backend and frontend code (project setup, Express modules, Prisma schema, React pages and Tailwind styling) following the structure described above.
- **Debugging:** Claude diagnosed several problems along the way:
  - Prisma refused to reset the test database when run by an AI agent, so we switched to a plain schema sync plus clearing tables before each test.
  - An npm peer-dependency conflict between Vite and Vitest versions.
  - A refactor that accidentally made a helper function call itself. The tests caught it immediately, which showed me why having tests before refactoring matters.
- **Screenshots and docs:** Claude wrote a script that clicked through the running app in a browser to capture the screenshots, generated the test reports, and drafted this README.
- **Review and submission:** in a second session I asked Claude to review the finished project against the assessment brief, list what was left, and collect the chat history for the `prompts/` folder. In the same session it set up the deployment test-first: tests for serving the React build from the API (RED), the implementation (GREEN), and the `render.yaml` file.
- Every commit where AI was used has a `Co-Authored-By` trailer.

### Chat history (`prompts/`)
The complete, unedited Claude Code sessions are in the [`prompts/`](prompts/) folder. They are the original `.jsonl` files that Claude Code saves automatically, copied byte for byte. Each line is one JSON message: user prompts, Claude's replies, and every tool call with its output.

| File | Session |
|---|---|
| `f87c5d88-….jsonl` | Main session: understanding the assessment, choosing the stack, building the backend and frontend test-first, screenshots, README |
| `bb2eab58-….jsonl` | Second session: reviewing the project against the brief, finding unfinished tasks, collecting this chat history, pushing to GitHub, deployment setup |

### Reflection
My background is mainly Java, so building a Node.js and React project in a short time would have been very hard for me alone. With Claude Code I could build a complete, tested app in one day. The AI did most of the typing, but I had to decide things and check them: which stack to use, whether each step was correct, and whether I could explain it. I asked it to explain things in simple English, and I made it go step by step so I understood each part before moving on.

What helped most was combining AI with TDD. Every feature started with failing tests, so "done" did not mean "the AI says it works". It meant the tests pass. This mattered more than I expected. In one refactor, a helper function accidentally called itself, and the tests caught it right away. The AI also got stuck sometimes: Prisma would not reset the test database, and some package versions conflicted. In those cases we had to look at the real error and find another way. So AI was fast, but not always right, and the tests and my own checks were the safety net.

The AI also helped me review my work at the end. When we compared the project with the assessment brief, we found the `prompts/` folder was still missing, even though the README already mentioned it. My main lesson is that AI makes writing code cheap, so my value is in asking the right questions, checking the output, and understanding every decision, like why booking uses a transaction or why the database's unique index guards the event code. I can explain each part of this project, and I would use AI the same way in a real team.
