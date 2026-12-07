# TripPass

Book a ticket for an event, get ranked suggestions for where to stay near the
venue on the event dates, and rent a car for the same days. Everything shows up
on one **My trip** page.

PLP "1 Million Devs for Africa" Full Stack capstone (Week 6), built solo.
See [docs/PLAN.md](docs/PLAN.md) for scope and the data model.

**Live demo:** https://trippass-eight.vercel.app (API: https://trippass-api.onrender.com, free plan, so the
first request after a quiet spell can take about a minute) · how it is hosted: [DEPLOYMENT.md](DEPLOYMENT.md) · who did what and AI use: [CONTRIBUTIONS.md](CONTRIBUTIONS.md)

> Status: work in progress. Done so far: auth, event catalog and search, ticket booking (stock limits, cancel, My tickets), saved events (synced to the account, guest list merged on login), ranked stay recommendations and room booking (advanced feature), car rentals (optional driver, 10% off 7+ days, no double booking), My trip, and an admin page (summary numbers, approve or cancel stays and cars, all ticket orders, create/edit/delete events and their ticket types).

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

```bash
cd api
npm test           # unit tests
npm run test:e2e   # e2e tests (no database needed)
```
