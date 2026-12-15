# SkillSwap — Peer Skill Exchange

SkillSwap is a peer-to-peer learning marketplace where members teach what they know and learn what they don't, paying with time credits instead of money.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. All data is stored in the browser's **LocalStorage**, so no database or environment variables are needed.

**Roll number:** 2601030170

## Features

- **Overview**: landing dashboard with your balance, upcoming sessions, and quick links.
- **Skill Marketplace**: browse offers, with search, category and level filters, and sorting.
- **Session Booking**: pick an open time slot and book with credits.
- **Credit Wallet**: current balance and a full transaction history.
- **My Sessions**: view, cancel, and rate the sessions you booked.
- **Mentor Desk**: create skill offers, manage slots, and mark sessions completed.
- **Demo member switcher** and a **Reset Demo Data** button to try the app from different perspectives.

## Business rules

| Rule | Behavior |
| --- | --- |
| Starting balance | Every new member starts with **10 credits** |
| Session cost | Each offer costs **1–5 credits** |
| Booking | Credits are deducted from the learner on booking |
| Insufficient credits | Booking is blocked |
| Own offers | Members cannot book their own offers |
| Slot reuse | An already booked slot cannot be booked again |
| Active booking limit | A learner can hold at most **3 active bookings** |
| Overlaps | Bookings whose times overlap an existing booking are blocked |
| Cancellation (2 hours or more before start) | **Full refund** |
| Cancellation (less than 2 hours before start) | **50% refund, rounded down** |
| Completed sessions | Cannot be cancelled |
| Completion | Mentors can complete a session only after its start time |
| Mentor earnings | Mentors receive credits only when a session is completed |
| Ratings | A completed session can be rated once (1–5 stars) |
| Persistence | All data survives a page refresh (LocalStorage) |

## Getting started

Requires **Node.js 20+** and **pnpm**.

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
pnpm build
pnpm start
```

## Project structure

```
app/
  layout.tsx            Root layout, fonts, metadata
  page.tsx              Entry page
  globals.css           Theme tokens (Tailwind v4)
components/skillswap/
  app-shell.tsx         Sidebar navigation and view switching
  store.tsx             React context + LocalStorage persistence
  home-view.tsx         Overview dashboard
  marketplace-view.tsx  Skill marketplace
  booking-view.tsx      Session booking
  wallet-view.tsx       Credit wallet
  sessions-view.tsx     My sessions (cancel / rate)
  mentor-desk-view.tsx  Mentor tools (offers / complete)
  ui.tsx                Shared UI primitives
lib/skillswap/
  logic.ts              Pure business-rule functions
  seed.ts               Demo seed data
  types.ts              Shared types
```

All business rules live in `lib/skillswap/logic.ts` as pure functions that take the current time as a parameter, so they're easy to test in isolation.

## Resetting data

Use **Reset Demo Data** in the sidebar, or clear the `skillswap:data:v1` key from your browser's LocalStorage.
