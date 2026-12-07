# FarmGrid

Full-stack agricultural equipment sharing and plot dispatch platform with an Express + Prisma + PostgreSQL backend (`server/`) and a React + Vite + Tailwind CSS frontend (`client/`).

## Backend (`server/`)

```bash
cd server
cp .env.example .env
# Update DATABASE_URL in .env to point to your PostgreSQL instance
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
```

API base: `http://localhost:5001/api`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST / GET | `/auth/login`, `/auth/demo-users` | Login & seeded demo accounts |
| GET / POST | `/users` | List / create users |
| GET / POST / PATCH / DELETE | `/farms`, `/farms/:id` | Farm CRUD |
| GET / POST / PATCH / DELETE | `/farms/:farmId/plots`, `/plots/:id` | 2D plot grid CRUD |
| GET / POST / PATCH / DELETE | `/equipment`, `/equipment/:id` | Equipment fleet management |
| GET / POST / PATCH | `/requests`, `/requests/:id` | Priority-scored resource requests |
| GET / POST / PATCH | `/bookings`, `/bookings/:id` | Equipment bookings |
| GET / POST | `/conflicts`, `/conflicts/:id/resolve` | Conflict & breakdown reallocation |
| GET / POST | `/weather-risks` | Regional weather risk windows |

## Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Runs at `http://localhost:5173` (proxies `/api` to `http://localhost:5001`). If the backend/PostgreSQL is not running yet, the frontend automatically falls back to an interactive Demo Mode using the seeded dataset.
