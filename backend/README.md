# Velmora Backend API (Multi-Vendor)

Production-style backend for a multi-vendor marketplace.

## Stack

- Node.js + Express + TypeScript
- Prisma ORM
- SQLite (local dev) - can switch to PostgreSQL in `schema.prisma`
- JWT auth + role guards (`CUSTOMER`, `VENDOR`, `ADMIN`)

## Setup

```bash
cd backend
npm install
copy .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

API base URL: `http://localhost:5000/api`

## Seed Accounts

- Admin: `admin@velmora.com` / `Admin@123`
- Vendor: `vendor@velmora.com` / `Vendor@123`
- Customer: `customer@velmora.com` / `Customer@123`

## Core Endpoints

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

### Vendors

- `GET /vendors` (approved vendors)
- `GET /vendors/me` (vendor dashboard)
- `PATCH /vendors/me`

### Products

- `GET /products`
- `GET /products/:id`
- `POST /products` (approved vendor only)
- `PATCH /products/:id` (owner vendor only)
- `DELETE /products/:id` (soft archive)

### Cart (customer only)

- `GET /cart`
- `POST /cart/items`
- `PATCH /cart/items/:id`
- `DELETE /cart/items/:id`
- `DELETE /cart/clear`

### Orders

- `POST /orders/checkout` (customer)
- `GET /orders/me` (customer)
- `GET /orders/vendor` (vendor)
- `PATCH /orders/:id/status` (admin)

### Admin

- `GET /admin/vendors/pending`
- `PATCH /admin/vendors/:id/status`
- `GET /admin/stats`

