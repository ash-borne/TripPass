# TripPass – project plan

TripPass lets a user book a ticket for an event, get a ranked list of places to
stay near the venue for the event dates, rent a car for the same dates, and see
the whole trip on one page. Built solo for the PLP Week 6 capstone.

## MVP scope

| Rubric area | What TripPass delivers |
| --- | --- |
| Core functionality | Browse and search events (text, city, category, date). Event detail with ticket types. Book tickets (stock limits). Saved events list. Stay recommendations for the event dates and room booking. Car rental for the event dates. **My trip** page. Admin: manage events, approve/cancel stays and rentals, view orders. |
| Code quality and Git | TypeScript API (NestJS, DTO validation), one feature branch per feature, merged with pull requests. |
| Testing and deployment | Unit tests (Prisma mocked) for pricing, recommendation ranking and clash checks. E2E tests for role checks, sold-out tickets and overlapping bookings. API on Render, client on Vercel. |
| UI/UX | One shared stylesheet, responsive cards and forms, clear empty and error states. |
| Advanced feature | **Ranked stay recommendations** (below). |
| Docs | README, DEPLOYMENT, CONTRIBUTIONS, 5–7 minute demo. |

## Advanced feature: stay recommendations

`GET /events/:id/stays?guests=2&sort=best`

1. Stay dates default to check-in on the event's first day and check-out the day after it ends.
2. Only places in the event's city with a room that fits the guests and is free for those dates.
3. Distance from the venue uses the haversine formula (latitude/longitude).
4. Score = 60% distance + 40% total price, each scaled 0–1 across the results. Lower is better.
5. `sort=distance` or `sort=price` re-orders by a single factor.

## Data model

- **User**: email, name, password hash, role `CUSTOMER | ADMIN`
- **Event**: title, description, category, city, venue, latitude, longitude, startDate, endDate, imageUrl
- **TicketType**: event, name (Regular, VIP), price, quantity, sold
- **TicketOrder**: user, ticket type, quantity, unitPrice, total, status `CONFIRMED | CANCELLED`
- **SavedEvent**: user + event (unique pair)
- **Accommodation**: name, city, address, latitude, longitude, rating, imageUrl
- **Room**: accommodation, name, capacity, pricePerNight
- **StayBooking**: user, room, event, checkIn, checkOut, guests, total, status `PENDING | CONFIRMED | CANCELLED`
- **Vehicle**: name, category, seats, city, pricePerDay, imageUrl
- **RentalBooking**: user, vehicle, event, startDate, endDate, total, status `PENDING | CONFIRMED | CANCELLED`

Prices are whole Kenyan shillings (KES).

## Main flow

Browse events → event page → book tickets → see recommended stays for the
event dates → book a room → rent a car for the event dates → **My trip** lists
the tickets, stay and car with one total. Admins create and edit events,
approve or cancel stay and rental bookings, and see all orders.

## Risky logic (tested first)

- Tickets cannot be oversold (atomic conditional update on `sold`).
- A room or car cannot be booked twice for overlapping dates (serializable transaction).
- Only admins reach admin routes (401 without a token, 403 for customers).
- Totals: tickets × price, nights × nightly rate, days × daily rate.

## Build order (one branch and PR each)

1. `main`: scaffold, auth, events catalog and search
2. `feature/tickets`: ticket types and orders
3. `feature/saved-events`: saved list
4. `feature/stays`: accommodations, recommendations, stay booking
5. `feature/rentals`: vehicles and rental booking
6. `feature/my-trip-admin`: My trip page and admin approvals
7. `feature/tests`, then deployment and docs
