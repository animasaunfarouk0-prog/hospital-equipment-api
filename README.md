# Hospital Equipment Availability Platform

Find hospitals that have the medical equipment you need, right now.

When a patient needs an oxygen concentrator, a ventilator or a dialysis machine, families often phone hospital after hospital to ask who has one free. This platform replaces those calls. Anyone can search for equipment and see nearby verified hospitals that have it, how far away each one is, and how recently the hospital updated its information. Hospital staff keep the information current by logging in and updating their own stock.

## Features

- **Public search** by equipment name, with an optional state filter
- **Distance sorting**: results are ordered nearest first when the searcher shares a location
- **Freshness label**: every result shows when it was last updated, and anything older than 24 hours is flagged as possibly out of date
- **Hospital accounts**: staff log in and set each item to Available, Limited or Unavailable, with a quantity
- **Verification**: new hospitals stay hidden from the public until an admin approves them
- **Ownership protection**: a hospital can only change its own data

## Tech stack

| Layer    | Technology                                          |
| -------- | --------------------------------------------------- |
| Runtime  | Node.js (ES modules)                                |
| Server   | Express 5                                           |
| Database | PostgreSQL                                          |
| ORM      | Prisma 6                                            |
| Auth     | JSON Web Tokens (`jsonwebtoken`) and `bcryptjs` |
| Safety   | `helmet`, `cors`, `express-rate-limit`        |
| Frontend | React (Vite)                                        |

## Requirements

- Node.js 18 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) or [Supabase](https://supabase.com) database works well)
- Git

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/animasaunfarouk0-prog/hospital-equipment-api.git
cd hospital-equipment-api
npm install
```

### 2. Set up environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DBNAME"
JWT_SECRET="a-long-random-string"
PORT=5001
FRONTEND_URL="http://localhost:3000"
NODE_ENV=development
```

| Variable         | What it is for                                                               |
| ---------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL` | Connection string for your PostgreSQL database                               |
| `JWT_SECRET`   | Secret used to sign login tokens. Use a long random value and never share it |
| `PORT`         | Port the API listens on (default 5001)                                       |
| `FRONTEND_URL` | The website address allowed to call the API (CORS)                           |
| `NODE_ENV`     | Set to `development` to print every database query in the terminal         |

To generate a strong secret:

```bash
node --input-type=module -e "import { randomBytes } from 'crypto'; console.log(randomBytes(32).toString('hex'))"
```

> Never commit your `.env` file. It is already listed in `.gitignore`.

### 3. Create the database tables

```bash
npx prisma migrate dev --name init
```

### 4. Add sample data

```bash
npm run seed
```

This creates 10 equipment types, 10 demo hospitals (already verified), a status for every item at every hospital, and two test accounts. The seed **wipes** the hospitals, users and availability tables before adding data, so only run it on a development database.

### 5. Start the server

```bash
npm run dev
```

You should see `DB Connected via Prisma` followed by `Server running on port 5001`. Check it at [http://localhost:5001/health](http://localhost:4000/health).

## Test accounts (demo only)

| Role           | Email                 | Password       |
| -------------- | --------------------- | -------------- |
| Admin          | `admin@example.com` | `Admin12345` |
| Hospital staff | `staff@example.com` | `Staff12345` |

Change or delete these before deploying anywhere real.

## Scripts

| Command               | What it does                                                                    |
| --------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`       | Starts the server and restarts it when you save a file                          |
| `npm start`         | Starts the server (for production)                                              |
| `npm run seed`      | Fills the database with sample data                                             |
| `npx prisma studio` | Opens a visual database viewer at [http://localhost:5555](http://localhost:5555) |

## API reference

All request and response bodies are JSON. Protected routes need the header `Authorization: Bearer YOUR_TOKEN`.

| Method | Address                            | Who can use it | What it does                                                    |
| ------ | ---------------------------------- | -------------- | --------------------------------------------------------------- |
| GET    | `/health`                        | Anyone         | Checks the server is running                                    |
| POST   | `/api/auth/register-hospital`    | Anyone         | Registers a hospital and its first user (hidden until verified) |
| POST   | `/api/auth/login`                | Anyone         | Returns a token                                                 |
| GET    | `/api/search`                    | Anyone         | Finds hospitals that have a piece of equipment                  |
| GET    | `/api/equipment`                 | Anyone         | Lists equipment types, optionally filtered by `?category=`    |
| GET    | `/api/hospitals/:id`             | Anyone         | One verified hospital with its equipment                        |
| PATCH  | `/api/hospitals/:id/verify`      | Admin          | Approves a hospital so it appears in search                     |
| GET    | `/api/availability/mine`         | Hospital staff | Lists the logged-in hospital's stock                            |
| PUT    | `/api/availability/:equipmentId` | Hospital staff | Updates (or adds) one item for the logged-in hospital           |

### Search

```
GET /api/search?equipment=oxygen&state=Lagos&lat=6.52&lng=3.37&radiusKm=25&limit=10
```

| Parameter        | Required | Description                                                                               |
| ---------------- | -------- | ----------------------------------------------------------------------------------------- |
| `equipment`    | Yes      | Text to match against equipment names, for example `oxygen`                             |
| `state`        | No       | Only hospitals in this state                                                              |
| `lat`, `lng` | No       | The searcher's location. Send both or neither. Enables distance and nearest-first sorting |
| `radiusKm`     | No       | Maximum distance when a location is given (default 50)                                    |
| `limit`        | No       | Maximum number of results (default 20, maximum 50)                                        |

Example response (shortened):

```json
{
  "count": 1,
  "results": [
    {
      "hospital": { "id": 7, "name": "Yaba Demo Teaching Hospital", "state": "Lagos" },
      "equipment": { "id": 1, "name": "Oxygen Concentrator" },
      "status": "AVAILABLE",
      "quantity": 6,
      "updatedAt": "2026-11-18T09:12:00.000Z",
      "isStale": false,
      "distanceKm": 1.9
    }
  ]
}
```

### Register a hospital

```
POST /api/auth/register-hospital
```

```json
{
  "email": "clinic@example.com",
  "password": "at-least-8-characters",
  "hospitalName": "Example Clinic",
  "address": "1 Example Street, Ikeja",
  "state": "Lagos",
  "lga": "Ikeja",
  "lat": 6.6,
  "lng": 3.35,
  "phone": "08000000000"
}
```

`lat` and `lng` must be numbers, not text. The new hospital does not appear in search until an admin verifies it.

### Update stock

```
PUT /api/availability/3
Authorization: Bearer YOUR_TOKEN
```

```json
{ "status": "LIMITED", "quantity": 2 }
```

`status` must be `AVAILABLE`, `LIMITED` or `UNAVAILABLE`. `quantity` is optional and must be 0 or more. The hospital is taken from the login token, never from the request body.

### Status codes

| Code      | Meaning                                      |
| --------- | -------------------------------------------- |
| 200 / 201 | Success / created                            |
| 400       | The request was invalid                      |
| 401       | Not logged in, wrong login, or expired token |
| 403       | Logged in but not allowed (wrong role)       |
| 404       | Not found (including unverified hospitals)   |
| 409       | Email already registered                     |
| 429       | Too many failed logins, try again later      |
| 500       | Unexpected server error                      |

## Project structure

```
hospital-equipment-api/
├── prisma/
│   ├── schema.prisma          # database tables
│   └── seed.js                # sample data
├── src/
│   ├── config/
│   │   └── db.js              # shared database connection
│   ├── routes/                # web addresses, wired to middleware and controllers
│   │   ├── searchRoute.js
│   │   ├── authRoutesjs
│   │   ├── equipmentRoute.js
│   │   ├── availabilityRoute.js
│   │   └── hospitalRoute.js
│   ├── middleware/            # checks that run before a controller
│   │   ├── guard.js          # requireAuth and requireRole (shared)
│   │   ├── searchMiddleware.js
│   │   ├── authMiddleware.js
│   │   ├── equipmentMiddleware.js
│   │   ├── availabilityMiddleware.js
│   │   └── hospitalMiddleware.js
│   ├── controllers/           # what each route actually does
│   │   ├── searchController.js
│   │   ├── authController.js
│   │   ├── equipmentController.js
│   │   ├── availabilityController.js
│   │   └── hospitalController.js
│   ├── services/
│   │   └── searchService.js  # search query and distance calculation
│   ├── app.js                 # Express setup
│   └── server.js              # starts the server
├── .env                       # secrets (never commit)
├── .gitignore
└── package.json
```

### How a request flows

```
Request → Route → Middleware → Controller → (Service) → Database
                                   ↓
                               Response
```

- **Route:** matches the web address to the right handlers
- **Middleware:** checks the request first (logged in? allowed? valid input?)
- **Controller:** does the work and sends the reply
- **Service:** holds heavier logic, such as the distance search

## Database

Four tables:

| Table            | Holds                                                                     |
| ---------------- | ------------------------------------------------------------------------- |
| `hospitals`    | name, address, state, location, phone, `verified`                       |
| `users`        | email, hashed password, role (`ADMIN` or `HOSPITAL_STAFF`), hospital  |
| `equipment`    | equipment types such as Ventilator                                        |
| `availability` | one row per hospital per equipment type: status, quantity, `updated_at` |

## Security

- Passwords are hashed with bcrypt and never stored as plain text
- Login tokens are signed and expire after 7 days
- A hospital's identity comes from its token, so it cannot edit another hospital's data
- Unverified hospitals are hidden from search and from the hospital detail address
- All database queries are parameterised, so search input cannot inject SQL
- Failed logins are rate limited, and all API traffic has a general limit
- `helmet` adds protective headers, and CORS is limited to the configured frontend address

## Frontend

The React website lives in a separate repository: [MedGrid Hospital Equipment Finder](<[your-frontend-repo-name<>).]([github.com/animasaunfarouk0-prog/medgrid-hospital-equipment-finder.git](https://github.com/animasaunfarouk0-prog/medgrid-hospital-equipment-finder.git))

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5001
```

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). It has a search page for the public and a login dashboard for hospital staff.

## Deployment

1. **Database:** use a hosted PostgreSQL such as Neon. For migrations, use the direct (non-pooled) connection string.
2. **Backend (Render or Railway):**
   - Build command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start command: `node src/server.js`
   - Environment variables: `DATABASE_URL`, `JWT_SECRET` (a new random value), `FRONTEND_URL`, `NODE_ENV=production`
3. **Frontend (Vercel or Netlify):** set `VITE_API_URL` to your live backend address, then set `FRONTEND_URL` on the backend to the live website address.
4. Remove or change the demo test accounts on the live database.

Free hosting plans may put the backend to sleep when it is idle, so the first request can take about a minute.

## Troubleshooting

| Problem                                          | What to try                                                                                               |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `Can't reach database server`                  | Run the command again (free databases sleep), check `DATABASE_URL`, or use the direct connection string |
| `Cannot use import statement outside a module` | Make sure `package.json` contains `"type": "module"`                                                  |
| `ERR_MODULE_NOT_FOUND`                         | Imports of your own files must end in `.js`, for example `'./app.js'`                                 |
| Login says wrong email or password               | Run `npm run seed` so the test accounts exist                                                           |
| Search returns nothing                           | Run the seed, and check that hospitals are `verified`                                                   |
| CORS error in the browser                        | Set `FRONTEND_URL` to the exact website address, without a trailing slash                               |

## Roadmap

- Update stock by SMS or WhatsApp so hospital staff do not need to open the app
- Patient alerts when a needed item becomes available nearby
- Group search results so each hospital appears once with all matching equipment
- More states, more equipment types, and partnerships with health authorities

## Notes on data

The seeded hospitals are made up and their coordinates are approximate. They exist only to demonstrate the platform. Real availability data must come from verified hospitals themselves.

## Author

Animasaun Farouk.
