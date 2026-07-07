# ERP System — PP/HDPE Woven Bag Business

Full-stack ERP with Next.js 14 frontend + Node/Express backend + PostgreSQL.

---

## 🚀 Quick Start (Docker — Recommended)

```bash
# 1. Clone the repo
git clone https://github.com/your-username/erp.git
cd erp

# 2. Copy env file and fill in your values
cp .env.example .env

# 3. Start everything
docker compose up -d

# 4. Seed the database (first time only)
docker compose exec backend npx prisma db seed
```

App runs at: http://localhost (via Nginx)
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api/v1
- Health check: http://localhost:5000/health

---

## 🛠 Local Development (No Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 15+

### Backend
```bash
cd backend
npm install
cp ../.env.example .env   # edit DATABASE_URL etc.
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

### Frontend
```bash
cd frontend
npm install
# create frontend/.env.local:
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1" > .env.local
npm run dev
```

---

## ☁️ Deploy to Vercel + Railway (Recommended for GitHub)

> GitHub Pages **cannot** host this app — it needs a backend + database.

### Frontend → Vercel
1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → Import repo
3. Set root directory: `frontend`
4. Add env variable: `NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api/v1`
5. Deploy

### Backend → Railway
1. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
2. Select the repo, set root: `backend`
3. Add a PostgreSQL plugin
4. Set env vars from `.env.example`
5. Add start command: `npx prisma migrate deploy && node dist/index.js`

---

## 📁 Project Structure

```
erp/
├── frontend/          # Next.js 14 app
│   ├── src/
│   │   ├── app/       # App Router pages
│   │   ├── components/
│   │   ├── lib/       # API client
│   │   └── store/     # Zustand auth store
│   └── next.config.js
├── backend/           # Express + Prisma API
│   ├── src/
│   │   ├── modules/   # Feature routes
│   │   ├── middleware/
│   │   └── utils/
│   └── prisma/
│       └── schema.prisma
├── nginx/             # Reverse proxy config
├── docker-compose.yml
└── .env.example
```

## 🔑 Default Login (after seed)

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@erp.com | Admin@123 |
| Accountant | accountant@erp.com | Staff@123 |
| Sales | sales@erp.com | Staff@123 |

> Change the password immediately after first login!

---

## 🔧 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Zustand, React Query |
| Backend | Node.js, Express, TypeScript, Prisma ORM |
| Database | PostgreSQL 16 |
| Auth | JWT (access + refresh tokens) |
| Deploy | Docker + Nginx / Vercel + Railway |
