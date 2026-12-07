# TripPass

Book a ticket for an event, get ranked suggestions for where to stay near the
venue on the event dates, and rent a car for the same days. Everything shows up
on one **My trip** page.

PLP "1 Million Devs for Africa" Full Stack capstone (Week 6), built solo.
See [docs/PLAN.md](docs/PLAN.md) for scope and the data model.

**Live demo:** https://trippass-eight.vercel.app (API: https://trippass-api.onrender.com, free plan, so the
first request after a quiet spell can take about a minute) · how it is hosted: [DEPLOYMENT.md](DEPLOYMENT.md) · who did what and AI use: [CONTRIBUTIONS.md](CONTRIBUTIONS.md)

## UN Sustainable Development Goals

- **SDG 8, Decent work and economic growth:** brings visitors to events and books local hotels and car hire, supporting tourism jobs.
- **SDG 11, Sustainable cities and communities:** ranks stays by distance to the venue, so visitors stay close and travel less.

## Features

- Register and log in (JWT), with customer and admin roles
- Event catalog with search by text, city, category and dates
- Ticket booking with stock limits (the last ticket can't be sold twice), and cancelling
- Saved events, kept on the account; a guest's list is merged in on login
- **Ranked stay recommendations** (advanced feature): places near the venue with a free room, scored 60% distance (haversine) and 40% price, then room booking
- Car rentals: optional driver, 10% off for 7+ days, no double booking
- **My trip**: ticket, stay and car on one page
- Admin page: summary numbers, approve or cancel stays and cars, all ticket orders, create/edit/delete events and ticket types

## Screenshots

| Events and search | Ranked stays near the venue |
| --- | --- |
| ![Events](docs/screenshots/events.jpg) | ![Stays](docs/screenshots/stays.jpg) |
| **Rent a car** | **My trip** |
| ![Cars](docs/screenshots/cars.jpg) | ![My trip](docs/screenshots/my-trip.jpg) |

**Admin:** approve stays and cars, see sales.

![Admin](docs/screenshots/admin.jpg)

## Tech stack

- **API:** NestJS 11, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL, JWT auth with roles
- **Client:** React 19, Vite, react-router-dom
- **Tests:** Jest (unit, Prisma mocked) and Supertest (e2e)

## Run locally

```bash
# API
cd api
cp .env.example .env          # then fill in DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev             # http://localhost:3000

# Client (second terminal)
cd client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Seeded accounts: `admin@trippass.test` and `customer@trippass.test`, using the
password set in `SEED_USER_PASSWORD`.

## Tests

69 unit tests (Prisma mocked) cover pricing, stay ranking, trip date rules and double-booking checks.
27 e2e tests cover login, roles (401/403), sold-out tickets and overlapping stay and car bookings.

```bash
cd api
npm test           # unit tests
npm run test:e2e   # e2e tests (no database needed)
```
