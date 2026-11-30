# FAYORA Beauty Studio

A full-stack web application for a modern hair, beauty and wellness studio. It has two connected sides:

1. **Customer website:** visitors browse services and prices, explore the gallery, read reviews and **book appointments online** (or via WhatsApp).
2. **Admin dashboard:** staff manage bookings, a calendar, services, stylists, the gallery, reviews, customers and business details.

Built with **React (Vite, Tailwind CSS)** and a **Laravel REST API** using **Sanctum** authentication and **MySQL**.

---

## What this project demonstrates

| Skill | Where to look |
|---|---|
| Full-stack development | React SPA in `frontend/` talking to a Laravel API in `backend/` |
| REST API development | `backend/routes/api.php`, controllers in `app/Http/Controllers/Api`, API Resources |
| Database design | 11 migrations with foreign keys, indexes, pivot table and enum statuses |
| Authentication & authorisation | Sanctum bearer tokens, `admin` / `staff` roles via custom `role` middleware |
| Business workflow automation | Availability engine, double-booking prevention, status workflow, automatic emails |
| Third-party integrations | WhatsApp click-to-chat, Google Maps embed, image upload and storage, email |
| Dashboard development | Statistics, revenue chart, popular services, calendar, CRUD screens |
| Testing | PHPUnit feature tests for booking rules, roles and the admin workflow |

---

## Features

### Customer website
- **Home:** hero, salon introduction, featured services, popular hairstyles, testimonials and booking call-to-action.
- **Services & pricing:** grouped by category (braiding, wigs, treatments, cuts, nails, makeup) with prices in US dollars (USD) and durations.
- **Gallery:** filter by category, plus a **before-and-after** filter with a drag-to-compare slider and a lightbox.
- **Online booking (4 steps):** service → stylist (or "no preference") → date & time → details.
  - Shows price and estimated duration.
  - Closed days and **unavailable time slots cannot be selected**.
  - The appointment starts as **pending**. The customer gets a reference (e.g. `FAY-7K2P9Q`), an "add to calendar" file, and an email if they gave one.
- **WhatsApp booking:** opens WhatsApp with a pre-filled message containing the service, stylist, preferred date and the customer's details.
- **Booking status page:** customers check their booking with their reference and phone number.
- **Reviews:** star rating and comment. Reviews are only published **after admin approval**.
- **Contact & location:** address, Google Maps, opening hours (today highlighted), phone, WhatsApp, social links.

### Admin dashboard
| Module | Functionality |
|---|---|
| Overview | Total / pending / confirmed / completed appointments, monthly revenue (vs last month), expected revenue, customers, average rating, 6-month revenue chart, most popular services, today's schedule, one-click confirm |
| Appointments | Filter by status, date, stylist and search; confirm, complete, cancel (with reason), reschedule (only free slots offered), internal notes, WhatsApp the customer; add phone/WhatsApp/walk-in bookings |
| Calendar | Day and week views, one lane per stylist, colour-coded by status, stylist filter |
| Services | Add, edit, delete (services with history are hidden instead), categories, featured flag, which stylists offer each service |
| Stylists | Profiles with photo upload, services offered, weekly availability (salon hours / custom hours / day off) |
| Gallery | Upload and edit images, before-and-after photos, categories, featured on the home page |
| Reviews | Approve, reject or delete |
| Customers | Search, visit counts, total spent, last/next visit, full history, staff notes |
| Settings | Business details, map location, social links, opening hours |
| Users | Admin and staff accounts (admin only) |
| My profile | Every user (admin or staff) can edit their name and email, change their password (other devices are signed out automatically), sign out, or sign out of all devices. Open it by clicking your name in the sidebar. |

**Roles:** *Admins* can do everything. *Staff* can manage appointments, the calendar, customers, reviews and the gallery, but not services, stylists, settings or users.

---

## How the booking engine works

**Availability** (`backend/app/Services/AvailabilityService.php`). A start time is offered only if:
1. the salon is open that day, and the stylist is working (stylists can have their own hours or days off),
2. the whole service fits inside both the salon's and the stylist's hours,
3. it doesn't overlap any of the stylist's pending, confirmed or completed appointments,
4. it isn't in the past, with a 60-minute minimum notice for online bookings.

**Double-booking prevention** (`backend/app/Services/BookingService.php`). Each booking runs inside a database transaction:

```
BEGIN
  SELECT ... FROM stylists WHERE id IN (...) ORDER BY id FOR UPDATE   -- lock the stylist(s)
  re-check availability for the requested time
  slot gone? → ROLLBACK, HTTP 409 "that time has just been booked"
  INSERT appointment (status = pending)
COMMIT
```

If two customers try to book the same stylist at the same moment, the row lock makes the second request wait. When it continues, it re-checks availability, finds the slot taken, and gets a **409**. The frontend then refreshes the times and asks the customer to choose another one. Locks are always taken in id order to avoid deadlocks.

**Workflow:** `pending → confirmed → completed`, and `pending/confirmed → cancelled`. Invalid changes are rejected with 422, and an appointment can't be completed before it starts. Customers are emailed when a booking is received, confirmed, rescheduled or cancelled. Staff also get a WhatsApp link with the confirmation message ready to send.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Lucide React |
| Backend | PHP 8.4+, Laravel 13, Laravel Sanctum, Form Requests, API Resources, Mailables |
| Database | MySQL (Eloquent ORM). Tests run on in-memory SQLite |
| Integrations | WhatsApp click-to-chat (`wa.me`), Google Maps embed, Laravel file storage, email |

## Database design

| Table | Purpose |
|---|---|
| `users` | Admin and staff accounts (`role`: admin/staff) |
| `customers` | Customer details, matched by phone so repeat bookings link up |
| `categories` | Hair styling & braiding, wigs, treatments, cuts, nails, makeup |
| `services` | Name, description, price, duration, featured/active flags → `categories` |
| `stylists` | Staff profiles and photos |
| `service_stylist` | Which stylists perform which services (many-to-many) |
| `working_hours` | Salon opening hours (`stylist_id` NULL) and stylists' own schedules |
| `appointments` | Bookings → `customers`, `services`, `stylists`, with status, price snapshot and timestamps |
| `gallery_images` | Photos with optional "before" image → `categories` |
| `reviews` | Ratings and comments with approval status → `services`, `customers` |
| `settings` | Business details (address, phone, WhatsApp, socials...) as key/value pairs |
| `personal_access_tokens` | Sanctum API tokens |

---

## Getting started

### Requirements
- **PHP 8.4+** with the `pdo_mysql`, `mbstring`, `openssl`, `fileinfo` and `gd` extensions, plus **Composer**
- **MySQL 8** (or MariaDB 10.6+). XAMPP, Laragon or Herd all work.
- **Node.js 20.19+**

### 1. Backend (Laravel API)

```bash
cd backend
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
```

Create an empty MySQL database called `fayora`, then check `DB_USERNAME` / `DB_PASSWORD` in `.env`.

```bash
php artisan migrate --seed    # tables + demo data (services, stylists, ~5 months of bookings)
php artisan storage:link      # makes uploaded images publicly accessible
php artisan serve             # http://localhost:8000
```

### 2. Frontend (React)

```bash
cd frontend
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:8000/api
npm run dev                   # http://localhost:5173
```

### Demo logins
Dashboard at **http://localhost:5173/admin**. Password for both: `Password123!`

| Role | Email |
|---|---|
| Admin | `admin@fayora.co.zw` |
| Staff | `staff@fayora.co.zw` |

### Running the tests

```bash
cd backend
php artisan test
```

The tests cover availability, booking, double-booking rejection (identical and overlapping times), "any stylist" assignment, repeat customers, validation, booking lookup, login, role permissions, the status workflow, emails and WhatsApp links, rescheduling, review approval and dashboard revenue.

### Emails
By default `MAIL_MAILER=log`, so emails are written to `storage/logs/laravel.log`. To send real emails, set SMTP details in `.env` (for example Mailtrap for testing, or your email provider).

### Demo images
The seeded gallery pictures are real photographs from [Pexels](https://www.pexels.com), used under the free [Pexels License](https://www.pexels.com/license/) (cropped to 800×1000). The people shown are models, not FAYORA clients, and before-and-after pairs are illustrative. Replace them with your own photos from **Dashboard → Gallery**.

Stylists are seeded **without photos** (the site shows a neutral avatar). Upload each stylist's real photo from **Dashboard → Stylists**.

| File | Pexels photo ID | File | Pexels photo ID |
|---|---|---|---|
| knotless-braids | 4708719 | gel-nails | 3997387 |
| goddess-locs | 15242871 | nail-art | 34885844 |
| cornrows | 5309723 | bridal-makeup | 20810489 |
| frontal-wig | 36288139 | soft-glam | 2011414 |
| closure-wig | 36288157 | silk-press | 12560398 |
| treatment-before / after | 7755473 / 6847646 | trim-before / after | 23349887 / 36200018 |

### Location & currency
The studio is set up for **Harare, Zimbabwe**: timezone `Africa/Harare`, local numbers like `077 123 4567` are converted to `+263` for WhatsApp links (`backend/app/Support/Phone.php`, `frontend/src/lib/whatsapp.js`), and the address/map can be changed in **Dashboard → Settings**. All prices are in **US dollars** (`frontend/src/lib/format.js`), and the email template shows `$… USD`.

---

## Project structure

```
fayora-beauty-studio/
├── backend/                       Laravel 13 API
│   ├── app/
│   │   ├── Http/Controllers/Api/  Public/ and Admin/ controllers
│   │   ├── Http/Middleware/       role check, force JSON
│   │   ├── Http/Requests/         booking validation
│   │   ├── Http/Resources/        JSON response shapes
│   │   ├── Models/                Eloquent models and relationships
│   │   ├── Services/              AvailabilityService, BookingService
│   │   ├── Mail/                  appointment emails
│   │   └── Support/Phone.php      phone normalisation, WhatsApp numbers
│   ├── database/migrations/       schema
│   ├── database/seeders/          demo data and placeholder images
│   ├── routes/api.php             all endpoints
│   └── tests/                     PHPUnit feature and unit tests
├── frontend/                      React + Vite + Tailwind
│   └── src/
│       ├── pages/site/            Home, Services, Gallery, Book, BookingStatus, Reviews, Contact
│       ├── pages/admin/           Overview, Appointments, Calendar, Services, Stylists, Gallery, Reviews, Customers, Settings, Users, Profile
│       ├── components/            UI kit, site layout, admin layout, appointment modal
│       ├── context/               site settings, auth, toasts
│       └── lib/                   API client, formatting, WhatsApp helpers
```

## API overview

Public: `GET /api/site`, `/api/categories`, `/api/services`, `/api/stylists?service_id=`, `/api/availability?service_id=&date=&stylist_id=`, `/api/gallery`, `/api/reviews`, `POST /api/reviews`, `POST /api/bookings`, `GET /api/bookings/{reference}?phone=`

Auth: `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/logout-all`, `PUT /api/auth/profile`, `PUT /api/auth/password`

Dashboard (`/api/admin/...`, Bearer token): `dashboard`, `appointments` (list, create, show, `status`, `reschedule`, `notes`), `customers`, `reviews`, `gallery`. Admin only: `services`, `categories`, `stylists` (incl. `photo`), `settings`, `settings/hours`, `users`.

## Deployment

The app is two parts that deploy separately: the **Laravel API** (needs PHP + MySQL) and the **React site** (static files). The recommended setup is **Railway** for the API and database, and **Vercel** for the site.

### Recommended: Railway (API + MySQL) and Vercel (site)

The repo already contains what Railway needs:
- `backend/railway.json` builds with Railpack, runs `php artisan migrate --force` before every deploy, and uses `/up` as the health check.
- `backend/config/filesystems.php` has Laravel serve uploaded images itself, so no `storage:link` symlink is needed.
- `bootstrap/app.php` trusts Railway's HTTPS proxy.

**1. Railway: database**
- Create a project, then choose **+ Create → Database → MySQL**.

**2. Railway: API service**
1. **+ Create → GitHub Repo →** pick this repo.
2. In the service's **Settings**:
   - **Root Directory:** `/backend`
   - **Railway Config File:** `/backend/railway.json`. Railway doesn't look inside the root directory for this file, so the full path is required.
   - **Networking → Generate Domain**. Note the URL, e.g. `https://fayora-api.up.railway.app`.
3. Add a **Volume** to the service, mounted at `/app/storage/app/public`. This keeps uploaded photos across deploys.
4. Under **Variables**, add the values below. Generate the key locally with `php artisan key:generate --show`.
   ```dotenv
   APP_NAME="FAYORA Beauty Studio"
   APP_ENV=production
   APP_DEBUG=false
   APP_KEY=base64:...                       # from key:generate --show
   APP_URL=https://<your-api>.up.railway.app
   APP_TIMEZONE=Africa/Harare
   FRONTEND_URL=https://<your-site>.vercel.app
   CORS_ALLOWED_ORIGINS=https://<your-site>.vercel.app
   LOG_CHANNEL=stderr
   DB_CONNECTION=mysql
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_DATABASE=${{MySQL.MYSQLDATABASE}}
   DB_USERNAME=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   SESSION_DRIVER=file
   CACHE_STORE=file
   QUEUE_CONNECTION=sync
   MAIL_MAILER=log                          # switch to smtp/resend/mailgun later for real emails
   MAIL_FROM_ADDRESS=bookings@fayora.co.zw
   MAIL_FROM_NAME="FAYORA Beauty Studio"
   ```
5. Deploy. Opening `https://<your-api>.up.railway.app/api` should return `{"status":"ok"}`.
6. **Optional, once only:** load the demo data, including the gallery photos. The volume must be attached first, so the images land on it. Use the [Railway CLI](https://docs.railway.com/guides/cli):
   ```bash
   railway link        # pick the project and API service
   railway ssh         # opens a shell in the running container
   php artisan db:seed --force
   ```
   Skip this to start with an empty salon, then create your admin account with `php artisan tinker` in the same shell:
   `App\Models\User::create(['name' => 'Your Name', 'email' => 'you@example.com', 'password' => 'a-strong-password', 'role' => 'admin']);`

**3. Vercel: website**
1. **Add New → Project →** import this repo.
2. **Root Directory:** `frontend`. Vercel detects Vite (build `npm run build`, output `dist`).
3. **Environment Variables:** `VITE_API_URL=https://<your-api>.up.railway.app/api`
4. Deploy, then copy the Vercel URL back into Railway's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS`. Railway redeploys automatically.

**4. After going live**
- If you seeded the demo data, sign in at `https://<your-site>.vercel.app/admin` and **change both demo passwords immediately** (My profile), or delete the demo users.
- Update the business details, opening hours and stylist photos from the dashboard.
- A custom domain can be added in Vercel (site) and Railway (API). Remember to update `APP_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` and `VITE_API_URL` to match.

### Other hosts: cPanel, a VPS or Laravel Forge
1. Point the web root at `backend/public`.
2. Upload the code (or `git clone`), then:
   ```bash
   composer install --no-dev --optimize-autoloader
   cp .env.example .env && php artisan key:generate
   ```
3. Edit `.env` for production:
   ```dotenv
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://api.your-domain.com
   FRONTEND_URL=https://your-domain.com
   CORS_ALLOWED_ORIGINS=https://your-domain.com
   DB_DATABASE=...  DB_USERNAME=...  DB_PASSWORD=...
   MAIL_MAILER=smtp  # plus your SMTP details, to send real booking emails
   ```
4. Set up the database, storage and caches:
   ```bash
   php artisan migrate --seed --force   # first deploy only; --seed adds the demo data
   php artisan storage:link
   php artisan config:cache && php artisan route:cache
   ```
5. **Change the demo passwords straight away** (Dashboard → My profile), or create real accounts in Users and delete the demo ones.

PHP needs the `pdo_mysql`, `mbstring`, `openssl` and `fileinfo` extensions (`gd` and `pdo_sqlite` too if you run the tests).

### Frontend on other static hosts (Netlify, cPanel…)
```bash
cd frontend
npm ci
VITE_API_URL=https://api.your-domain.com/api npm run build   # output: frontend/dist
```
Upload `frontend/dist`. It's a single-page app, so every URL must fall back to `index.html`. That's already set up for Netlify (`public/_redirects`), Vercel (`vercel.json`) and Apache/cPanel (`public/.htaccess`). On Netlify or Vercel, set `VITE_API_URL` as an environment variable, with build command `npm run build` and base/root directory `frontend`.

## License

MIT
