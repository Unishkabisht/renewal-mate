<div align="center">

# 🔄 RenewalMate

### *Cancel before another auto-renewal quietly wins.*

**A lightweight, privacy-first subscription tracker and renewal reminder tool built for individuals who are tired of surprise charges.**

![Landing Page](docs/assets/landing.png)

[![Angular](https://img.shields.io/badge/Angular-13-DD0031?style=flat-square&logo=angular)](https://angular.io/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://mysql.com/)
[![JWT](https://img.shields.io/badge/Auth-JWT-black?style=flat-square&logo=jsonwebtokens)](https://jwt.io/)

</div>

---

## 📖 The Problem

You subscribed to a streaming service. Then a design tool. A SaaS trial. A news site. Each one quietly charges you every month or year, and you only notice when you check your bank statement — *after* the charge.

> **The average person wastes ₹3,000–8,000/year on forgotten subscriptions.**

There is no simple, focused tool that:
- Reminds you **before** a charge hits
- Lets you make a **keep/cancel decision in one click**
- Works without connecting to your bank account

RenewalMate solves this. It is a manual-entry subscription tracker that sends you an email **2 days before** every renewal, so you can decide whether to keep or cancel on your terms.

**Target users:** Students and young professionals juggling 5–15 digital subscriptions across entertainment, productivity, and education.

---

## ✨ Features

| Feature | Status |
|---|---|
| 🔐 Email/password sign up & login with JWT | ✅ v1 |
| ➕ Manually add subscriptions (name, amount, billing cycle, renewal date) | ✅ v1 |
| 🗂️ Category tagging (Entertainment, Productivity, etc.) | ✅ v1 |
| 📊 Dashboard with monthly/yearly spend + category breakdown | ✅ v1 |
| 📅 Upcoming renewals sorted by nearest date | ✅ v1 |
| 📧 Email reminders 2 days before + on renewal day | ✅ v1 |
| ✅ One-click Keep / Cancel decision via email link | ✅ v1 |
| 🌍 50+ currency symbols supported | ✅ v1 |
| 🎨 Glassmorphic UI with animated sidebar | ✅ v1 |
| 📱 WhatsApp reminders | 🔜 v2 (paid tier) |
| 🏦 Auto-detect via bank statement / UPI | 🔜 v2 |
| 👨‍👩‍👧 Family/shared subscriptions | 🔜 v3 |

---

## 🖼️ Screenshots

### Landing Page
The landing page explains the core value proposition and lets users sign up in one click.

![Landing Page](docs/assets/landing.png)

### Dashboard
The authenticated dashboard shows your spend summary, upcoming renewals, and spend-by-category breakdown — all in a beautiful glassmorphic layout.

> Dashboard with sidebar navigation, stat cards, and upcoming renewals list

---

## 🏗️ Architecture

![Architecture Diagram](docs/assets/architecture.jpg)

### Stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 13, TypeScript, SCSS (Glassmorphism) |
| **Backend** | Node.js, Express.js |
| **Database** | MySQL 8+ |
| **Auth** | JWT (via `jsonwebtoken`), bcrypt |
| **Scheduler** | `node-cron` (runs every 15 minutes) |
| **Email** | Nodemailer (SMTP) |

### How it fits together

```
Browser (Angular, :4200)
    │
    │   HTTP + Bearer JWT
    ▼
Express API (:4000)
    ├── POST /api/auth/signup       Create account
    ├── POST /api/auth/login        Get JWT
    ├── GET  /api/dashboard         Spend summary + upcoming renewals
    ├── GET  /api/subscriptions     List all subscriptions
    ├── POST /api/subscriptions     Add subscription
    ├── PUT  /api/subscriptions/:id Edit subscription
    ├── DEL  /api/subscriptions/:id Delete subscription
    ├── POST /api/reminders/:id/keep     → Roll forward + schedule next cycle
    └── POST /api/reminders/:id/cancel  → Mark subscription cancelled
    │
    ▼
MySQL (subs-tracker DB)
    ├── users
    ├── subscriptions
    └── reminders

node-cron (every 15 min)
    └── Scans for due reminders → sends email → marks sentAt
        └── If renewal date passed → rolls next_renewal_date forward
```

---

## 🔁 User Flow

```mermaid
flowchart TD
    A([User visits RenewalMate]) --> B{Has account?}
    B -- No --> C[Sign Up with email + password]
    B -- Yes --> D[Sign In]
    C --> E[JWT issued, redirect to Dashboard]
    D --> E

    E --> F[View Dashboard\nMonthly spend · Upcoming renewals]
    F --> G[Click Add Subscription]
    G --> H[Fill form: Name, Amount, Cycle, Next Renewal Date]
    H --> I[POST /api/subscriptions]
    I --> J[Reminder records created in DB\n−2 days + renewal day]
    J --> F

    K([node-cron runs every 15 min]) --> L{Any reminders due?}
    L -- No --> K
    L -- Yes --> M[Send reminder email\nwith Keep / Cancel links]

    M --> N{User action?}
    N -- Keep --> O[POST /reminders/:id/keep\nRoll forward next_renewal_date\nSchedule next reminder cycle]
    N -- Cancel --> P[POST /reminders/:id/cancel\nSet status = cancelled\nDelete pending reminders]
    N -- No action / timeout --> Q[Auto-roll forward\nAssume kept, schedule next cycle]

    O --> F
    P --> F
    Q --> F
```

---

## 🗄️ Data Model

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | VARCHAR | Display name |
| `email` | VARCHAR (unique) | Login identifier |
| `passwordHash` | VARCHAR | bcrypt hash |
| `tier` | ENUM('free','paid') | Default `'free'` |
| `createdAt` | DATETIME | |

### `subscriptions`
| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `userId` | FK → users | |
| `serviceName` | VARCHAR | e.g. `"Netflix"` |
| `amount` | DECIMAL(10,2) | |
| `currency` | VARCHAR(3) | Default `'INR'` |
| `billingCycle` | ENUM | `weekly / monthly / yearly / custom` |
| `customCycleDays` | INT (nullable) | Only for `billing_cycle = 'custom'` |
| `nextRenewalDate` | DATE | Recalculated after each cycle |
| `category` | VARCHAR (nullable) | e.g. `"Entertainment"` |
| `status` | ENUM('active','cancelled') | Default `'active'` |
| `createdAt` | DATETIME | |
| `updatedAt` | DATETIME | |

### `reminders`
| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `subscriptionId` | FK → subscriptions | |
| `scheduledFor` | DATETIME | When to fire |
| `sentAt` | DATETIME (nullable) | `null` until sent |
| `type` | ENUM('email','whatsapp') | v1 = email only |
| `userAction` | ENUM('pending','kept','cancelled') | Default `'pending'` |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+
- **MySQL** 8+
- An SMTP account (optional — without it, reminders are previewed in the console)

### 1. Clone the repo

```bash
git clone https://github.com/your-username/subscription-tracker.git
cd subscription-tracker
```

### 2. Set up the database

```bash
# Log in to MySQL
mysql -u root -p

# Create the database
CREATE DATABASE `subs-tracker`;
EXIT;

# Run migrations
cd backend
node src/scripts/migrate.js

# (Optional) Seed demo data
node src/scripts/seed.js
```

### 3. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=4000
CLIENT_URL=http://localhost:4200
JWT_SECRET=your-super-secret-key

DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=subs-tracker

# Optional — leave blank to preview emails in console
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=RenewalMate <reminders@renewalmate.app>
```

### 4. Start the backend

```bash
cd backend
npm install
npm run dev
# → API running at http://localhost:4000
```

### 5. Start the frontend

```bash
cd frontend
npm install
npm start
# → App running at http://localhost:4200
```

Open **http://localhost:4200**, sign up, and add your first subscription!

---

## 📁 Project Structure

```
subscription-tracker/
├── backend/
│   ├── src/
│   │   ├── app.js                  Express app setup
│   │   ├── server.js               Entry point
│   │   ├── config.js               Env-based config
│   │   ├── middleware/
│   │   │   ├── auth.js             JWT verification
│   │   │   ├── asyncHandler.js     Error wrapper
│   │   │   └── errorHandler.js     Global error handler
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── subscriptionRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   └── reminderRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── subscriptionService.js
│   │   │   ├── dashboardService.js
│   │   │   ├── reminderService.js
│   │   │   ├── reminderScheduler.js  node-cron job
│   │   │   └── emailService.js       Nodemailer wrapper
│   │   ├── db.js                   MySQL connection pool
│   │   ├── utils/
│   │   │   ├── dates.js            Date arithmetic helpers
│   │   │   ├── money.js            Currency normalization
│   │   │   └── apiError.js         Custom error class
│   │   └── scripts/
│   │       ├── migrate.js          DB schema creation
│   │       └── seed.js             Demo data
│   └── package.json
│
└── frontend/
    └── src/
        └── app/
            ├── app.component.*         Root layout (dual: public / authenticated)
            ├── app-routing.module.ts
            ├── app.module.ts
            ├── components/
            │   └── sidebar/            Animated glassmorphic sidebar
            ├── guards/
            │   └── auth.guard.ts       Protects /dashboard, /add-subscription
            ├── interceptors/
            │   └── auth.interceptor.ts Auto-attaches Bearer token
            ├── pages/
            │   ├── home/               Landing page
            │   ├── signin/             Login form
            │   ├── signup/             Register form
            │   ├── dashboard/          Main authenticated view
            │   └── add-subscription/  Add new subscription form
            └── services/
                ├── auth.service.ts     JWT + user state (BehaviorSubject)
                ├── dashboard.service.ts
                └── subscription.service.ts
```

---

## 🔔 Reminder Flow (Detailed)

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Angular Frontend
    participant API as Express API
    participant DB as MySQL
    participant CRON as node-cron
    participant EMAIL as Nodemailer

    U->>FE: Add subscription (Netflix, ₹649, monthly, renews Sep 15)
    FE->>API: POST /api/subscriptions
    API->>DB: INSERT INTO subscriptions
    API->>DB: INSERT INTO reminders (Sep 13 09:00) ← 2 days before
    API->>DB: INSERT INTO reminders (Sep 15 09:00) ← renewal day

    CRON-->>DB: Every 15 min: SELECT * FROM reminders WHERE scheduledFor <= NOW() AND sentAt IS NULL
    DB-->>CRON: [reminder for Sep 13]
    CRON->>EMAIL: sendReminderEmail({ to, subject, keep_link, cancel_link })
    CRON->>DB: UPDATE reminders SET sentAt = NOW()

    U->>API: POST /reminders/:id/keep (clicks email link)
    API->>DB: UPDATE reminders SET userAction = 'kept'
    API->>DB: UPDATE subscriptions SET nextRenewalDate = Oct 15
    API->>DB: INSERT new reminder records for Oct 13 + Oct 15

    Note over U,DB: OR if user cancels:
    U->>API: POST /reminders/:id/cancel
    API->>DB: UPDATE subscriptions SET status = 'cancelled'
    API->>DB: DELETE pending reminders for this subscription
```

---

## ⚠️ Edge Cases Handled

| Scenario | How it's handled |
|---|---|
| Renewal date in the past on creation | Validation error, form blocked |
| Cron downtime causes missed reminder | Catch-up: fires immediately on next cron run (queries `scheduledFor <= NOW()`) |
| SMTP failure | Logs error, continues — does not crash scheduler |
| User deletes subscription with pending reminders | `DELETE FROM reminders WHERE subscriptionId = ?` on deletion |
| No action taken on reminder | Treated as "assumed kept" — next_renewal_date auto-rolled forward |
| Custom billing cycle with `days = 0` | Validation error in backend |

---

## 🗺️ Roadmap

### v1 (current)
- [x] Manual subscription tracking
- [x] Email reminders (cron)
- [x] Keep / Cancel one-click flow
- [x] Dashboard with spend summary + category breakdown
- [x] 50+ currencies
- [x] Glassmorphic UI with animated sidebar

### v2
- [ ] Free tier cap: 5 subscriptions (upgrade prompt)
- [ ] WhatsApp reminders via Twilio (paid tier)
- [ ] Edit & delete subscriptions from dashboard
- [ ] Category filter and search
- [ ] User-defined reminder lead time (1, 3, 7 days)

### v3
- [ ] Auto-detect subscriptions from UPI / bank statement upload
- [ ] Gmail OAuth to parse subscription confirmation emails
- [ ] Family / shared subscription tracking
- [ ] Mobile app (React Native) with push notifications

---

## 📊 Success Metrics

| Metric | Target |
|---|---|
| Activation | % of users who add ≥ 1 subscription within 24h of signup |
| 30-day retention | % of users who log in again within 30 days |
| Reminder CTR | > 40% of reminders result in a Keep / Cancel action |
| Money saved | Self-reported cancellations via post-reminder survey |
| Paid conversion | % of free users upgrading within 60 days |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit: `git commit -m "feat: your feature"`
4. Push: `git push origin feat/your-feature`
5. Open a Pull Request

---

## 📄 License

MIT © RenewalMate Contributors

---

<div align="center">
  <b>Made with ♥ to save you from surprise charges.</b><br>
  <i>Stop paying for things you forgot you subscribed to.</i>
</div>
