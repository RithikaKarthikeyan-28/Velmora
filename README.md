# Velmora Fullstack (Frontend + Multi-Vendor Backend)

This project now includes:

- Frontend: React + TypeScript + Vite marketplace UI (matching your design)
- Backend: Express + TypeScript + Prisma APIs for real multi-vendor flows

## Frontend Run

```bash
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

Optional frontend env:

```bash
# .env in project root
VITE_API_BASE_URL=http://localhost:5000/api
```

## Backend Run

```bash
cd backend
npm install
copy .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

Backend URL: `http://localhost:5000/api`

See backend docs here: [backend/README.md](backend/README.md)

## Multi-Vendor Features Added

- JWT auth with roles: customer, vendor, admin
- Vendor onboarding with pending/approved/rejected lifecycle
- Vendor-owned product management
- Marketplace product listing with filtering/sorting
- Customer cart and checkout
- Order creation with stock decrement in DB transaction
- Vendor order visibility for their own line items
- Admin vendor approval and marketplace stats

