# Gold, Silver & Jewellers

A jewellery storefront and operations dashboard for a shop that publishes metal rates and accepts cash-on-delivery orders. Customers can browse by collection, check the latest shop rates and place an order. Staff manage products, rates and order status from one dashboard.

| Bangles | Necklaces | Studs |
| :---: | :---: | :---: |
| ![Bangles](gold-silver-jewellers/public/images/bengles.jpeg) | ![Necklace](gold-silver-jewellers/public/images/necklace.jpeg) | ![Stud earrings](gold-silver-jewellers/public/images/stud.jpeg) |

**React 19 · TypeScript · Tailwind CSS · Laravel 12 · MySQL**

## How pricing works

The store displays two kinds of prices.

- **Metal rates.** Staff enter the 24K gold, silver and platinum rates. The [rate controller](gold-silver-jewellery-backend/app/Http/Controllers/Rate/MetalRateController.php) derives the 22K, 21K and 18K gold rates. The [storefront ticker](gold-silver-jewellers/src/components/RatesTicker.tsx) requests the latest shop rates every three minutes and displays PKR per tola.
- **Collection prices.** Each [collection card](gold-silver-jewellers/src/pages/Collections.tsx) adds the product's fixed price and making charges. Changing the ticker alone does not reprice these cards.

## From catalog to delivery

| Step | Interface | What happens |
| --- | --- | --- |
| Publish | `/admin/categories` and `/admin/products` | Create a category and add a piece with an image, metal type and pricing details. |
| Browse | `/collections` | Filter the catalog by category and page through the results. |
| Order | `/cart` | Submit customer details, delivery address and cart items through the [cash-on-delivery flow](gold-silver-jewellers/src/components/Cart.tsx). |
| Review | `/admin/orders` | Filter orders and update their status to pending, completed, failed or canceled. |

See the [API routes](gold-silver-jewellery-backend/routes/api.php) and [order controller](gold-silver-jewellery-backend/app/Http/Controllers/Api/OrderController.php) for the request and status handling.

## Local development

Use PHP 8.2–8.4 with MySQL support, Composer, MySQL, Node.js 22.12 or later and npm. Start with a fresh clone and an empty local database.

### Laravel API

```bash
cd gold-silver-jewellery-backend
composer install
cp .env.example .env
php artisan key:generate
```

Set the database name, username and password in the backend `.env`. Set `APP_URL` to `http://127.0.0.1:8000`. Then run

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

Check [the API connection](http://127.0.0.1:8000/api/connection-test). The [seeder](gold-silver-jewellery-backend/database/seeders/DatabaseSeeder.php) creates a local admin account. Add categories, products and rates through the dashboard to populate the storefront.

### React storefront

Create `gold-silver-jewellers/.env.local` with the following entry.

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

> **Local browser access**
>
> The checked-in [CORS configuration](gold-silver-jewellery-backend/config/cors.php) allows the hosted origins. For local integration, include the exact frontend origin `http://localhost:3000` in your development copy's allowed origins and clear any cached Laravel configuration. Otherwise, the browser will block requests even if the API opens directly.

In a second terminal, start from the repository root.

```bash
cd gold-silver-jewellers
npm ci
npm run dev
```

Open [the dashboard login](http://localhost:3000/login) or [the collections page](http://localhost:3000/collections). Keep seeded accounts local and verify server-side authorization on management routes before exposing the API publicly.
