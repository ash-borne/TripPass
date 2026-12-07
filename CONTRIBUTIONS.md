# Contributions

TripPass is a solo project for the PLP Week 6 capstone, by Joseph Nyandiko.

## Who did what

| Area | Work |
| --- | --- |
| Idea and scope | Picked the trip idea (ticket + stay + car), the features and the advanced feature (ranked stays). See [docs/PLAN.md](docs/PLAN.md). |
| API | NestJS modules: auth and roles, events and search, tickets, saved events, stays, rentals, admin summary. Prisma schema, migrations and seed data. |
| Client | React pages: events, event detail, stays, cars, saved, My trip, login/register, admin. |
| Tests | 69 unit tests (Prisma mocked) and 27 e2e tests (Supertest). |
| Deployment | Prisma Postgres database, API on Render, client on Vercel ([DEPLOYMENT.md](DEPLOYMENT.md)). |
| Testing by hand | Every feature checked in the browser, on desktop and mobile, then on the live site. |

## How the work was done

- One branch per feature, pushed to GitHub, then merged into `main`:
  `feature/saved-events`, `feature/stays`, `feature/rentals`, `feature/admin`, `feature/deploy`.
- Before each merge: unit tests, e2e tests, lint and both builds had to pass.
- Commit messages say what the change does (for example "Car rentals: vehicles, pricing with
  discount and driver, rental booking and My trip").

## Use of AI

I used **Claude Code** as a pair programmer during the whole build.

- **AI helped with:** cleaning code, tests and docs; finding bugs (for example event
  dates sent to Prisma as text, which caused a 500); explaining errors during deployment.
- **I did:** chose the idea and what to build, wrote first drafts of code, reviewed and ran every change, tested each feature in
  the browser, made all commits and pushes, and set up the database, Render and Vercel accounts.
- Every change was run and tested before it was committed.
