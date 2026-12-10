# Acquisitions — E-Commerce API & Demo Storefront

A full-featured e-commerce REST API built with **Node.js**, **Express 5**, **Drizzle ORM**, and **PostgreSQL (Neon)**, paired with a lightweight interactive storefront UI for exploring the catalog, cart, checkout, orders, and product reviews directly in the browser.

---

## Key Features

- **Interactive Demo Storefront (`/`)**
  - Browse products with live search, category pills, brand & in-stock filters, sorting (`newest`, `price_asc`, `price_desc`, `rating_desc`, `popularity_desc`, `name_asc`), and pagination.
  - Inspect product details, select variants, read verified reviews, and submit new reviews.
  - Persistent guest shopping bag (`guest_cart_id` HTTP-only cookie) that automatically merges into the user's cart on sign-in or sign-up.
  - One-click demo customer login, saved-address or inline-address checkout, and order history with cancellation & automatic stock restoration.
- **Product Catalog & Search**
  - Hierarchical categories (`?tree=true`), brands, products, and product variants (`SKU`, attributes JSONB, price adjustments, independent stock).
  - PostgreSQL full-text search + `ILIKE` fallback, price bracket faceting (`?includeFacets=true`), rating filters, and pagination metadata.
- **Shopping Cart & Transactional Checkout**
  - Atomic stock validation, variant pricing (`salePrice ?? basePrice + priceAdjustment`), and transactional/batched inventory deduction on checkout.
  - Idempotent checkout via `Idempotency-Key` header (replaying the same key returns the existing order without double-charging or double-decrementing stock).
  - Configurable flat-rate and free-country shipping calculation (`SHIPPING_FLAT_RATE`, `SHIPPING_FREE_COUNTRIES`).
  - Order lifecycle state machine (`pending` → `paid` → `processing` → `shipped` → `delivered`, plus `cancelled` and `refunded` with automatic stock restocking).
- **Addresses & Moderated Reviews**
  - Customer shipping & billing address book with a single-default-per-type database constraint.
  - Product reviews with automatic `verifiedPurchase` detection, `pending` → `approved` / `rejected` admin moderation, and automatic product `averageRating` & `reviewCount` recalculation.
- **Authentication, RBAC & Security**
  - JWT authentication stored in HTTP-only cookies (and accepted via `Authorization: Bearer <token>`), bcrypt password hashing, and Zod request validation.
  - Role-based permissions for `customer`, `vendor` (own products & inventory), and `admin` (categories, brands, order status, review moderation, all users).
  - Helmet security headers, CORS, Winston logging, and optional Arcjet shield/rate-limiting (`ARCJET_KEY`).

---

## Tech Stack

- **Runtime & Framework:** Node.js (ESM), Express 5
- **Database & ORM:** PostgreSQL (Neon Serverless), Drizzle ORM & Drizzle Kit
- **Validation & Security:** Zod, JWT (`jsonwebtoken`), `bcrypt`, Helmet, Arcjet
- **Testing & Quality:** Jest, Supertest, ESLint, Prettier
- **Containers:** Docker & Docker Compose (Neon Local for dev, Neon Cloud for prod)

---

## Setup Steps

### 1. Local Setup (Node.js + Neon Cloud / PostgreSQL)

1. **Install dependencies:**

   ```sh
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:

   ```sh
   cp .env.example .env
   ```

   Key variables in `.env`:
   - `PORT=3000`
   - `NODE_ENV=development`
   - `DATABASE_URL` — PostgreSQL / Neon connection string
   - `JWT_SECRET` — Secret used to sign session tokens
   - `ARCJET_KEY` — _(Optional)_ Arcjet key for shield & rate limiting
   - `SHIPPING_FLAT_RATE` — _(Optional, default `0`)_ Flat shipping fee
   - `SHIPPING_FREE_COUNTRIES` — _(Optional)_ Comma-separated free-shipping countries (e.g. `US,CA`)

3. **Run database migrations:**

   ```sh
   npm run db:migrate
   ```

4. **Seed sample demo data (categories, brands, 12 products, variants, reviews, demo users):**

   ```sh
   npm run db:seed
   ```

5. **Start the development server:**

   ```sh
   npm run dev
   ```

   Open <http://localhost:3000> in your browser to use the interactive storefront, or call `/api` directly.

### Demo Accounts (created by `npm run db:seed`)

Default password for all seeded demo accounts: `Demo1234!` (override via `DEMO_USER_PASSWORD`).

| Role       | Email                      | Capabilities                                                                    |
| :--------- | :------------------------- | :------------------------------------------------------------------------------ |
| `customer` | `demo@acquisitions.shop`   | Browse, cart, saved shipping address, checkout, orders, reviews                 |
| `vendor`   | `vendor@acquisitions.shop` | Manage own products & variants (`GET /api/products/mine`, `POST /api/products`) |
| `admin`    | `admin@acquisitions.shop`  | Manage categories, brands, order statuses, review moderation, users             |

---

### 2. Docker Development with Neon Local

Copy `.env.development.example` to `.env.development` and set `NEON_API_KEY`, `NEON_PROJECT_ID`, and `PARENT_BRANCH_ID`. Neon Local creates an ephemeral branch from `PARENT_BRANCH_ID` and cleans it up when the Compose stack stops.

```sh
docker compose up --build
```

Run migrations and seed inside the running app container:

```sh
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed
```

The app is available at <http://localhost:3000>.

### 3. Production with Neon Cloud

Copy `.env.production.example` to `.env.production` and set `DATABASE_URL` to your Neon Cloud connection string (do not run Neon Local in production).

```sh
docker compose -f docker-compose.prod.yml up --build -d
```

Stop the production stack with:

```sh
docker compose -f docker-compose.prod.yml down
```

---

## Available Scripts

| Command                | Description                                                                       |
| :--------------------- | :-------------------------------------------------------------------------------- |
| `npm run dev`          | Start server with Node `--watch` mode                                             |
| `npm start`            | Start server in production mode                                                   |
| `npm run db:generate`  | Generate Drizzle SQL migrations from `src/models/*.js`                            |
| `npm run db:migrate`   | Apply Drizzle migrations to `DATABASE_URL`                                        |
| `npm run db:seed`      | Idempotently seed demo users, categories, brands, products, variants, and reviews |
| `npm run db:studio`    | Launch Drizzle Studio                                                             |
| `npm test`             | Run Jest + Supertest suite                                                        |
| `npm run lint`         | Run ESLint across the codebase                                                    |
| `npm run format:check` | Check Prettier formatting                                                         |

---

## API Examples

All examples below assume the server is running at `http://localhost:3000`. Cookie-based auth uses `-c cookies.txt` / `-b cookies.txt` with `curl`.

### Health & API Status

```sh
curl http://localhost:3000/health
curl http://localhost:3000/api
```

### Authentication

**Sign up a new customer:**

```sh
curl -X POST http://localhost:3000/api/auth/sign-up \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "password": "Password123!"
  }'
```

**Sign in (using the seeded demo customer) and check current user/permissions:**

```sh
curl -X POST http://localhost:3000/api/auth/sign-in \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "demo@acquisitions.shop",
    "password": "Demo1234!"
  }'

curl -b cookies.txt http://localhost:3000/api/auth/me
curl -b cookies.txt http://localhost:3000/api/auth/permissions
```

### Catalog: Categories, Brands & Products

**List categories (flat or nested tree) and brands:**

```sh
curl http://localhost:3000/api/categories
curl "http://localhost:3000/api/categories?tree=true"
curl http://localhost:3000/api/brands
```

**Search, filter, sort, and request price facets:**

```sh
curl "http://localhost:3000/api/products?search=stoneware&categorySlug=tableware-kitchen&inStock=true&sortBy=price_asc&includeFacets=true"
```

**Get a single product by ID or slug (includes `variants`):**

```sh
curl http://localhost:3000/api/products/fluted-stoneware-pour-over-carafe
```

**Create a product (Vendor or Admin):**

```sh
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "title": "Hand-Thrown Ceramic Matcha Bowl",
    "description": "Wide stoneware bowl with a speckled celadon interior glaze.",
    "categoryId": 2,
    "brandId": 1,
    "basePrice": 48,
    "sku": "HC-MATCHA-99",
    "stockQuantity": 15
  }'
```

### Shopping Cart (Guest or Authenticated)

**Add an item to the cart, update quantity, and inspect cart:**

```sh
curl -X POST http://localhost:3000/api/cart/items \
  -H "Content-Type: application/json" \
  -c cookies.txt -b cookies.txt \
  -d '{
    "productId": 1,
    "quantity": 2
  }'

curl -b cookies.txt http://localhost:3000/api/cart

curl -X PATCH http://localhost:3000/api/cart/items/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{ "quantity": 3 }'
```

### Addresses & Idempotent Checkout

**Save a shipping address:**

```sh
curl -X POST http://localhost:3000/api/addresses \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "type": "shipping",
    "name": "Demo Customer",
    "line1": "248 Mercer Street, Apt 4B",
    "city": "New York",
    "state": "NY",
    "postalCode": "10012",
    "country": "US",
    "isDefault": true
  }'
```

**Checkout from cart (with `Idempotency-Key`):**

```sh
curl -X POST http://localhost:3000/api/orders/checkout \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: checkout-demo-001" \
  -b cookies.txt \
  -d '{
    "shippingAddressId": 1,
    "tax": 0,
    "shipping": 0
  }'
```

**List orders and cancel an order (restocks items automatically):**

```sh
curl -b cookies.txt http://localhost:3000/api/orders
curl -X POST -b cookies.txt http://localhost:3000/api/orders/1/cancel
```

### Product Reviews & Moderation

**Read approved reviews and submit a new review (Customer):**

```sh
curl http://localhost:3000/api/products/1/reviews

curl -X POST http://localhost:3000/api/products/1/reviews \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "rating": 5,
    "title": "Daily staple",
    "body": "Beautiful finish and pours cleanly without dripping."
  }'
```

**Moderate pending reviews (Admin):**

```sh
curl -b admin_cookies.txt "http://localhost:3000/api/reviews/moderation?status=pending"

curl -X PATCH http://localhost:3000/api/reviews/1/moderation \
  -H "Content-Type: application/json" \
  -b admin_cookies.txt \
  -d '{ "status": "approved" }'
```
