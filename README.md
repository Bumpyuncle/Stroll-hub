# Stroll Hub

Stroll Hub is a web app for **Stroll Gaming Association**, a (fictional) gaming association with PCs, consoles, a board game room and a stream studio. Members book rooms, sign up for events and keep track of their membership. Admins manage members, payments, events and rooms. Every morning the app posts a summary of the day to the association's Discord.

Built by Ali Al-Moushahidi as the degree project (examensarbete) for the YH program *Frontendutveckling med React*, December 2026.

**Live:** https://stroll-hub.vercel.app _(update with your own URL)_

## Features

**Visitors**
- Today's room board on the start page: every room on a timeline from 10:00 to 22:00, with the current time marked
- Event list with filters (type, upcoming/past) and event pages

**Members**
- Sign up and log in (email and password)
- Sign up for events and cancel, see who else is going
- Book rooms by the hour (paying members only), see free times per day, cancel bookings
- "My page" with membership status, upcoming bookings and events

**Admins**
- Overview: members, payments, room use over the last 30 days, bookings the next 7 days
- Members: search, mark as paid/not paid, give or remove the admin role
- Create, edit and delete events and rooms
- Settings: turn the Discord daily summary on/off, preview it and send it now

### Booking rules

All rules are checked on the server, not only in the form (`app/actions/bookings.ts`):

| Rule | Value |
| --- | --- |
| Opening hours | 10:00–22:00 |
| Length | 1–3 whole hours |
| How far ahead | up to 30 days |
| Who can book | paying members and admins |
| Double booking | not possible: overlap check and insert run in one serializable transaction |
| Events | a room can't be booked while it has an event |
| One place at a time | a member can't book two rooms at the same time |

## Tech stack

| Part | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| Styling | Tailwind CSS 4, Familjen Grotesk typeface |
| Database | PostgreSQL on Neon |
| ORM | Prisma 7 with the `pg` driver adapter |
| Auth | Own session handling: bcrypt password hashes, JWT in an httpOnly cookie (jose) |
| Validation | Zod |
| Hosting | Vercel (automatic deploys from `main`) |
| Scheduled jobs | Vercel Cron |
| Integrations | Discord webhook |
| Tests | Node's built-in test runner via tsx |
| CI | GitHub Actions: type check, lint, tests |

## Project structure

```
app/                  Pages and routes (App Router)
  (auth)/             Log in and sign up
  actions/            Server Actions: auth, events, bookings, admin
  admin/              Admin pages (protected by role)
  api/cron/           Daily Discord summary, called by Vercel Cron
  bookings/ dashboard/ events/ rooms/
components/           UI components, grouped by feature
lib/
  dal.ts              Data Access Layer: who is logged in (checked against the database)
  session.ts          Creating, reading and deleting the session cookie
  booking.ts          Free/booked slots for a room and day
  slots.ts            Pure slot logic (unit tested)
  format.ts           Dates and times, always in Swedish time
  discord.ts          Builds and sends the Discord message
  rules.ts            Booking rules in one place
prisma/
  schema.prisma       Database schema
  seed.ts             Demo data
proxy.ts              Quick cookie check before protected pages
tests/                Unit tests
```

## Data model

```
User 1─* Booking *─1 Room
User 1─* EventRegistration *─1 Event *─0..1 Room
User 1─* Event (created by)
Setting (key/value switches, e.g. Discord summary on/off)
```

## Run it locally

Requirements: Node.js 20+, a free [Neon](https://neon.tech) database.

```bash
git clone https://github.com/Bumpyuncle/stroll-hub.git
cd stroll-hub
npm install
cp .env.example .env        # then fill in the values
npx prisma migrate dev      # creates the tables
npx prisma db seed          # demo data
npm run dev                 # http://localhost:3000
```

Demo accounts (all with the password `password123`):

| Email | Role |
| --- | --- |
| admin@stroll.gg | Admin |
| sara@stroll.gg | Member, paid |
| noah@stroll.gg | Member, not paid |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npx prisma studio` | Browse the database |
| `npx prisma db seed` | Reset the demo data |

## Deployment

The app is deployed on Vercel. Every push to `main` deploys automatically. Environment variables (see `.env.example`) are set in the Vercel project settings. The Discord summary runs once a day via the cron job in `vercel.json` (06:00 UTC, which is 07:00 Swedish winter time; on Vercel's free plan it can run any time within that hour).
