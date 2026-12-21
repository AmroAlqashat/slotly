# Slotly

Slotly is an appointment booking app.

**Businesses** sign up, list their services with a duration and price, set their weekly working hours, and manage the appointments customers book with them: confirm, complete, or reject.

**Customers** sign up, browse and search businesses, pick a service and a free time slot, and book it. They can see their upcoming and past appointments and cancel the ones that haven't happened yet.

Free slots are calculated from the business's working hours and existing bookings, so a time can never be booked twice.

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

## Running it locally

You need Node.js 20+ and PostgreSQL.

**Backend** (http://localhost:3000)

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/slotly"
JWT_SECRET="your-secret"
CLIENT_URL="http://localhost:4000"
```

Then:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

`npx prisma db seed` wipes the database and fills it with demo data: 2 customers, 14 businesses across all categories with their services, open 09:00–18:00 every day, and a few appointments.

**Demo accounts** (all use the password `adminadmin`)

| Role     | Email                    | What to try                                    |
| -------- | ------------------------ | ---------------------------------------------- |
| Customer | `admin@gmail.com`        | Has an upcoming, a pending, and a past booking |
| Business | `iron-gym@example.com`   | Confirm or reject a pending booking            |
| Business | `calm-spa@example.com`   | Complete a confirmed booking                   |
| Business | `glow-salon@example.com` | See a completed booking in Past                |

**Frontend** (http://localhost:4000)

```bash
cd client
npm install
npm run dev
```
