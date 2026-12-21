# Slotly

Slotly is an appointment booking app.

**Businesses** sign up, list their services with a duration and price, set their weekly working hours, and manage the appointments customers book with them: confirm, complete, or reject.

**Customers** sign up, browse and search businesses, pick a service and a free time slot, and book it. They can see their upcoming and past appointments and cancel the ones that haven't happened yet.

Free slots are calculated from the business's working hours and existing bookings, so a time can never be booked twice.

<div align="center">

https://github.com/user-attachments/assets/e2af8edb-00d0-4fc8-a771-8744821de26b

</div>

## Tech

- **Backend:** NestJS, Prisma, PostgreSQL
- **Frontend:** Next.js, React
- **Auth:** JWT access and refresh tokens in httpOnly cookies, with customer and business roles

## Database

```mermaid
flowchart LR
  Users["<b>Users</b><hr/>id<br/>email<br/>passwordHash<br/>role<br/>refreshTokenHash"]
  Customers["<b>Customers</b><hr/>id<br/>userId<br/>firstName<br/>lastName<br/>phone"]
  Businesses["<b>Businesses</b><hr/>id<br/>userId<br/>ownerFirstName<br/>ownerLastName<br/>businessName<br/>businessCategory<br/>description<br/>address<br/>phone<br/>secondaryPhone"]
  Services["<b>Services</b><hr/>id<br/>businessId<br/>name<br/>description<br/>durationMinutes<br/>price<br/>isActive"]
  Availabilities["<b>Availabilities</b><hr/>id<br/>businessId<br/>dayOfWeek<br/>startTime<br/>endTime"]
  Appointments["<b>Appointments</b><hr/>id<br/>customerId<br/>businessId<br/>serviceId<br/>price<br/>startsAt<br/>endsAt<br/>status"]

  Users -- "1 : 1" --> Customers
  Users -- "1 : 1" --> Businesses
  Customers -- "1 : N" --> Appointments
  Businesses -- "1 : N" --> Appointments
  Businesses -- "1 : N" --> Services
  Businesses -- "1 : N" --> Availabilities
  Services -- "1 : N" --> Appointments
```

## API

Everything except the landing route and the auth routes needs a logged-in user with the right role.

**Auth**

| Method | Endpoint                | Description                                  |
| ------ | ----------------------- | -------------------------------------------- |
| POST   | `/auth/signup/customer` | Create a customer account                    |
| POST   | `/auth/signup/business` | Create a business account with working hours |
| POST   | `/auth/login`           | Log in and set the auth cookies              |
| POST   | `/auth/refresh`         | Get new tokens using the refresh token       |
| POST   | `/auth/logout`          | Log out and clear the auth cookies           |
| GET    | `/auth/me`              | Get the logged-in user, their role, and id   |

**Customers**

| Method | Endpoint                                     | Description                                 |
| ------ | -------------------------------------------- | ------------------------------------------- |
| GET    | `/customers/:id`                             | View profile                                |
| PATCH  | `/customers/:id`                             | Edit profile, email, or password            |
| GET    | `/customers/:id/appointments?tab=`           | Upcoming or past appointments               |
| POST   | `/customers/:id/appointments`                | Book an appointment                         |
| DELETE | `/customers/:id/appointments/:appointmentId` | Cancel an appointment                       |
| GET    | `/customers/businesses?search=&category=`    | Search businesses                           |
| GET    | `/customers/businesses/:businessId`          | View a business with its services and hours |
| GET    | `/customers/businesses/:businessId/slots`    | Free time slots for a service on a date     |

**Businesses**

| Method | Endpoint                                           | Description                        |
| ------ | -------------------------------------------------- | ---------------------------------- |
| GET    | `/businesses/:id/profile`                          | View profile                       |
| PATCH  | `/businesses/:id/profile`                          | Edit profile, email, or password   |
| GET    | `/businesses/services`                             | List services                      |
| POST   | `/businesses/services`                             | Add a service                      |
| PATCH  | `/businesses/services/:serviceId`                  | Edit or deactivate a service       |
| GET    | `/businesses/availability`                         | View working hours                 |
| PUT    | `/businesses/availability`                         | Replace working hours for the week |
| GET    | `/businesses/appointments?tab=`                    | Upcoming or past appointments      |
| PATCH  | `/businesses/appointments/:appointmentId/confirm`  | Confirm a pending appointment      |
| PATCH  | `/businesses/appointments/:appointmentId/complete` | Complete a confirmed appointment   |
| DELETE | `/businesses/appointments/:appointmentId`          | Reject a pending appointment       |

## Run it with one command (Docker)

You only need [Docker](https://docs.docker.com/get-docker/). No Node.js or PostgreSQL install.

```bash
git clone https://github.com/AmroAlqashat/slotly.git
cd slotly
docker compose up --build
```

Open http://localhost:4000. The first build takes a few minutes.

This starts three containers:

| Container | What it runs                        | Port |
| --------- | ----------------------------------- | ---- |
| `db`      | PostgreSQL 17                       | -    |
| `api`     | NestJS backend                      | 3000 |
| `web`     | Next.js frontend (production build) | 4000 |

On every start, the `api` container applies the migrations and **re-seeds the database**, so you always begin with the same demo data (see [Demo accounts](#demo-accounts)). Anything you create is wiped on the next start.

To stop it, press `Ctrl+C`, or run `docker compose down`.

### Before deploying it for real

The Docker setup is made for trying the app on your own machine. Before putting it on a server, change these in `docker-compose.yml`:

- **`JWT_SECRET`**: set a long random secret. Anyone who knows it can forge logins.
- **Database password**: change `POSTGRES_PASSWORD` and the password inside `DATABASE_URL` to match.
- **URLs**: set `CLIENT_URL` (api) and `NEXT_PUBLIC_API_URL` (web build arg) to your real domains. `NEXT_PUBLIC_API_URL` is baked in at build time, so rebuild after changing it.
- **HTTPS**: serve the app over HTTPS and set `NODE_ENV: production` on the api, so the auth cookies are sent only over secure connections.
- **Seeding**: remove `node dist-seed/prisma/seed.js` from the `CMD` in the root `Dockerfile`, or every restart will wipe your real data.
- **Database storage**: add a volume to `db` so the data survives when the container is removed.

## Running it locally (without Docker)

You need Node.js 20+ and PostgreSQL.

**1. Clone the repo**

```bash
git clone https://github.com/AmroAlqashat/slotly.git
cd slotly
```

**2. Backend** (http://localhost:3000)

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/slotly"
JWT_SECRET="your-secret"
CLIENT_URL="http://localhost:4000"
```

Then install, set up the database, and start the server:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

`npx prisma db seed` wipes the database and fills it with demo data: 2 customers, 14 businesses across all categories with their services, open 09:00–18:00 every day, and a few appointments.

**3. Frontend** (http://localhost:4000)

In a second terminal, create `client/.env`:

```env
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

Then:

```bash
cd client
npm install
npm run dev
```

## Demo accounts

All accounts use the password `adminadmin`.

| Role     | Email                    | What to try                                    |
| -------- | ------------------------ | ---------------------------------------------- |
| Customer | `admin@gmail.com`        | Has an upcoming, a pending, and a past booking |
| Business | `iron-gym@example.com`   | Confirm or reject a pending booking            |
| Business | `calm-spa@example.com`   | Complete a confirmed booking                   |
| Business | `glow-salon@example.com` | See a completed booking in Past                |

The other businesses follow the same pattern, like `sharp-barbers@example.com` or `tire-pro@example.com`.
