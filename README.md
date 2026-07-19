<div align="center">

# ⚡ VoltPulse

### Dealer & Fleet Health Console for TI Clean Mobility

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-00d8ff?style=for-the-badge&logo=react&logoColor=white)](https://www.mongodb.com/mern-stack)
[![Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![MongoDB Atlas](https://img.shields.io/badge/DB-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

**An internal operations dashboard for TI Clean Mobility (TICMPL) — tracking dealer performance, telematics-based battery health, SLA-tracked service cases, and warranty claims across Montra, Cellestial, and Rhino EV lines, with a safe AI layer powered by Google Gemini.**

[Screenshots](#-screenshots) · [Features](#-features) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [AI Architecture](#-ai-architecture--the-safety-design) · [Demo Accounts](#-demo-accounts) · [Project Structure](#-project-structure)

</div>

---

## 📸 Screenshots

### 📊 Dashboard & Analytics
<img src="screenshots/dashboard.png" width="100%" alt="Dashboard Overview" />

### 🤖 Ask VoltPulse (AI-Assisted Operations)
<img src="screenshots/ask_ai.png" width="100%" alt="Ask VoltPulse AI" />

### 🏪 Dealer Performance & Scorecards
<img src="screenshots/dealers.png" width="100%" alt="Dealers Scorecard" />

<details>
<summary><b>View More Screenshots (Fleet, Tickets, Claims, Digests, Login)</b></summary>
<br/>

#### 🔋 Fleet & Battery Health
<img src="screenshots/fleet.png" width="100%" alt="Fleet Management" />

#### 🎫 SLA-Tracked Service Tickets
<img src="screenshots/tickets.png" width="100%" alt="Service Tickets" />

#### 📋 Warranty Claims & AI Summary
<img src="screenshots/warranty.png" width="100%" alt="Warranty Claims" />

#### 📝 AI Weekly Digests (Drafting & Review)
<img src="screenshots/digests.png" width="100%" alt="AI Weekly Digests" />

#### 🔑 Authentication
<img src="screenshots/login.png" width="100%" alt="Login Page" />

</details>

---

## 🏢 Business Context

**TI Clean Mobility** (subsidiary of Murugappa Group) is scaling its EV business with:

| Brand | Type | Battery |
|-------|------|---------|
| 🛺 **Montra** | Electric 3-wheelers | 10 kWh |
| 🚜 **Cellestial** | Electric tractors | 28 kWh |
| 🚛 **Rhino** | Heavy-duty trucks | 175 kWh |

With **100+ dealers** across 5 regions and telematics on every Montra vehicle, leadership prioritizes **dealer engagement** and **cost control**. VoltPulse gives regional and dealer ops teams a single console to act on both.

---

## ✨ Features

### 📊 Network Health Dashboard
Real-time KPIs — dealer count, active vehicles, open tickets, SLA breaches, sales attainment — with interactive charts powered by Recharts.

### 🏪 Dealer Performance Tracking
Searchable dealer directory with composite scorecards (50% sales + 50% SLA compliance), filterable by region and category (Platinum → Authorized).

### 🔋 Fleet & Battery Health
Vehicle-level SoH monitoring with color-coded health indicators, charge cycle tracking, warranty/AMC window visibility, and telemetry trend charts.

### 🎫 SLA-Tracked Service Tickets
Full ticket lifecycle — create, assign, resolve, close — with auto-calculated SLA due dates per priority level (Critical: 8h, High: 24h, Medium: 48h, Low: 72h). File attachments supported.

### 📋 Warranty Claim Management
Claim pipeline tracking with AI-generated draft summaries. Every AI summary requires explicit human approval before finalization — the responsible AI gate.

### 🤖 Ask VoltPulse (AI-Powered Queries)
Natural language queries routed through Google Gemini's function calling to a **fixed whitelist of 7 tools**. The LLM never writes database queries — it only selects from pre-built aggregation pipelines with sanitized arguments.

### 📝 AI Weekly Digests
Auto-generated operational summaries using real metrics. All digests are **DRAFT** until a human reviewer approves or rejects them.

### 🔐 Role-Based Access Control
4 roles with **server-side middleware enforcement** — not just UI restrictions:

| Role | Scope |
|------|-------|
| **Admin** | Full network access |
| **Regional Manager** | Own region only |
| **Dealer** | Own dealership only |
| **Technician** | Own dealership only |

### 🔍 Global Search
Cross-entity instant search across dealers, vehicles, tickets, and warranty claims with debounced API calls.

---

## 🛠 Tech Stack

<table>
<tr>
<td><b>Frontend</b></td>
<td>React 19 · Vite 8 · Tailwind CSS v4 · Recharts · React Router 7 · Axios · Lucide Icons</td>
</tr>
<tr>
<td><b>Backend</b></td>
<td>Node.js · Express 5 · Mongoose 9 · JWT (jsonwebtoken) · bcryptjs · Multer · Helmet · Morgan</td>
</tr>
<tr>
<td><b>Database</b></td>
<td>MongoDB Atlas (free tier) · 7 collections with aggregation pipelines</td>
</tr>
<tr>
<td><b>AI</b></td>
<td>Google Gemini API (gemini-2.0-flash) · Function calling · Keyword fallback router</td>
</tr>
<tr>
<td><b>Testing</b></td>
<td>Jest · Supertest · Vitest · React Testing Library</td>
</tr>
</table>

**100% free tier** — no paid APIs, no paid hosting required.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 20+**
- **MongoDB Atlas** account (free M0 cluster) or local MongoDB
- **Google Gemini API key** ([Get free key](https://aistudio.google.com/apikey))

### 1️⃣ Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/voltpulse.git
cd voltpulse
npm run install:all
```

### 2️⃣ Configure Environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your credentials:
```env
PORT=5050
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/voltpulse?retryWrites=true&w=majority
JWT_SECRET=your-long-random-secret-here
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash
```

### 3️⃣ Seed the Database

```bash
npm run seed
```

This populates your database with realistic demo data:
- 🏪 14 dealers across 5 regions
- 🚗 ~157 vehicles (Montra, Cellestial, Rhino)
- 📡 ~1,884 simulated telemetry readings
- 🎫 60 service tickets with SLA tracking
- 📋 25 warranty claims
- 📝 1 DRAFT AI digest

### 4️⃣ Start Development Servers

```bash
# Terminal 1 — Backend API
npm run dev:api

# Terminal 2 — Frontend
npm run dev:web
```

| Server | URL |
|--------|-----|
| API | http://localhost:5050 |
| Frontend | http://localhost:5173 |

---

## 👤 Demo Accounts

> **Password for all accounts:** `Password123!`

| Email | Role | Scope |
|-------|------|-------|
| `admin@voltpulse.in` | Admin | Full network |
| `rm.south@voltpulse.in` | Regional Manager | South region |
| `rm.west@voltpulse.in` | Regional Manager | West region |
| `dealer.chennai@voltpulse.in` | Dealer | Montra Ambattur Motors |
| `tech.chennai@voltpulse.in` | Technician | Montra Ambattur Motors |

> **Note:** RBAC scoping is enforced in **backend middleware**, not just the UI. A dealer user's API token will only return their dealership's data even if called directly.

---

## 🧠 AI Architecture — The Safety Design

> **Core principle: The LLM never writes or executes database queries.**

This is the design decision that makes VoltPulse defensible in technical interviews.

### How Ask VoltPulse Works

```
User Question (natural language)
        │
        ▼
┌─────────────────────┐
│  Google Gemini API   │  Function calling mode
│  (gemini-2.0-flash)  │  with TOOL_CATALOG
└────────┬────────────┘
         │ Returns: tool name + arguments
         ▼
┌─────────────────────┐
│  Argument Sanitizer  │  Validates against allowlists:
│                      │  • Regions: [North, South, East, West, Central]
│                      │  • Product lines: [Montra, Cellestial, Rhino]
│                      │  • Priorities: [low, medium, high, critical]
│                      │  • Numeric bounds enforced
└────────┬────────────┘
         │ Sanitized args only
         ▼
┌─────────────────────┐
│  Hand-written        │  Pre-built MongoDB aggregation
│  Aggregation         │  pipelines — NOT LLM-generated
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│  Validation Report   │  Shows: tool used, routing mode,
│  + Narrated Response │  "raw query executed: No"
└─────────────────────┘
```

### Tool Whitelist (7 functions)

| Tool | Purpose |
|------|---------|
| `dealers_behind_target` | Dealers below monthly sales target |
| `sla_breaches` | Open tickets past SLA due date |
| `low_battery_health` | Vehicles with degraded battery SoH |
| `dealer_scorecard` | Composite dealer ranking |
| `ticket_volume_by_line` | Ticket stats by product line |
| `warranty_claim_stats` | Warranty pipeline summary |
| `fleet_account_health` | Enterprise fleet battery overview |

### AI Safety Gates

| Feature | Gate | How it works |
|---------|------|-------------|
| Ask VoltPulse | Tool whitelist | LLM can only select from 7 pre-defined functions |
| Ask VoltPulse | Arg sanitization | Every argument validated against allowlists |
| Claim Summaries | DRAFT → Approve | AI generates draft, human must approve |
| Weekly Digests | DRAFT → Approve | AI generates draft, human must approve |

> **Fallback:** If the Gemini API is unavailable, a deterministic keyword router selects tools — the whitelist path still applies.

---

## 📁 Project Structure

```
voltpulse/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── aiController.js       # Ask, digests, tool list
│   │   │   ├── authController.js     # Login, JWT issuance
│   │   │   ├── claimController.js    # Warranty CRUD + AI summary
│   │   │   ├── dashboardController.js # Overview KPIs + search
│   │   │   ├── dealerController.js   # Dealer list + scorecard
│   │   │   ├── ticketController.js   # Ticket CRUD + attachments
│   │   │   └── vehicleController.js  # Fleet list + telemetry
│   │   ├── middleware/
│   │   │   ├── auth.js               # JWT verify + RBAC + data scoping
│   │   │   └── errorHandler.js       # Centralized error handler
│   │   ├── models/
│   │   │   ├── AIDigest.js           # Weekly digest schema
│   │   │   ├── Dealer.js             # Dealer with region/category
│   │   │   ├── ServiceTicket.js      # SLA-tracked tickets
│   │   │   ├── TelemetryReading.js   # Battery telemetry data
│   │   │   ├── User.js              # Auth with role enum
│   │   │   ├── Vehicle.js            # Fleet with SoH tracking
│   │   │   └── WarrantyClaim.js      # Claims with AI summary
│   │   ├── routes/                   # 7 RESTful route files
│   │   ├── seeds/
│   │   │   └── seed.js               # Realistic data generator
│   │   ├── services/
│   │   │   ├── aiService.js          # Gemini function calling + whitelist
│   │   │   └── uploadService.js      # Local / Cloudinary uploads
│   │   ├── tests/                    # Jest + Supertest suites
│   │   ├── app.js                    # Express app factory
│   │   └── server.js                 # Entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShell.jsx          # Top navbar + search + mobile nav
│   │   │   └── ui.jsx                # Reusable UI primitives
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # JWT auth state management
│   │   ├── lib/
│   │   │   ├── api.js                # Axios instance + interceptors
│   │   │   └── format.js             # Date, currency, status formatters
│   │   ├── pages/
│   │   │   ├── AskPage.jsx           # AI natural language queries
│   │   │   ├── ClaimsPage.jsx        # Warranty claims + AI summary
│   │   │   ├── DashboardPage.jsx     # KPIs + charts
│   │   │   ├── DealersPage.jsx       # Dealer directory
│   │   │   ├── DigestsPage.jsx       # AI weekly digests
│   │   │   ├── LoginPage.jsx         # JWT authentication
│   │   │   ├── TicketsPage.jsx       # Service ticket management
│   │   │   └── VehiclesPage.jsx      # Fleet & battery health
│   │   ├── App.jsx                   # Routes + protected layout
│   │   ├── index.css                 # Global styles
│   │   └── main.jsx                  # React entry point
│   ├── vite.config.js
│   └── package.json
├── .gitignore
├── package.json                      # Root workspace scripts
└── README.md
```

---

## 🧪 Testing

```bash
# Backend tests (Jest + Supertest)
cd backend && npm test

# Frontend tests (Vitest)
cd frontend && npm test
```

---

## 🌐 Deployment (Free Tier)

| Component | Platform | Tier |
|-----------|----------|------|
| Frontend | [Vercel](https://vercel.com) | Free |
| Backend | [Render](https://render.com) | Free |
| Database | [MongoDB Atlas](https://www.mongodb.com/atlas) | Free M0 |
| AI | [Google Gemini](https://ai.google.dev) | Free |

Set `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and CORS origins accordingly.

---

## 📡 API Endpoints

<details>
<summary><b>Authentication</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

</details>

<details>
<summary><b>Dealers</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dealers` | List dealers (filterable) |
| GET | `/api/dealers/scorecard` | Dealer rankings |

</details>

<details>
<summary><b>Vehicles</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/vehicles` | List vehicles (filterable) |
| GET | `/api/vehicles/:id` | Vehicle detail |
| GET | `/api/vehicles/:id/telemetry` | Telemetry readings |
| GET | `/api/vehicles/analytics/soh` | SoH distribution |

</details>

<details>
<summary><b>Service Tickets</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tickets` | List tickets (filterable) |
| POST | `/api/tickets` | Create ticket |
| GET | `/api/tickets/:id` | Ticket detail |
| PATCH | `/api/tickets/:id` | Update status |
| POST | `/api/tickets/:id/attachments` | Upload attachment |
| GET | `/api/tickets/analytics/trends` | Ticket volume trends |

</details>

<details>
<summary><b>Warranty Claims</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/claims` | List claims (filterable) |
| GET | `/api/claims/:id` | Claim detail |
| PATCH | `/api/claims/:id` | Update claim |
| POST | `/api/claims/:id/ai-summary` | Generate AI summary |
| POST | `/api/claims/:id/ai-summary/approve` | Approve AI summary |
| POST | `/api/claims/:id/documents` | Upload document |
| GET | `/api/claims/analytics/stats` | Claim statistics |

</details>

<details>
<summary><b>AI</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/ask` | Ask VoltPulse (natural language) |
| GET | `/api/ai/tools` | List tool whitelist |
| GET | `/api/ai/digests` | List digests |
| POST | `/api/ai/digests` | Generate digest draft |
| PATCH | `/api/ai/digests/:id/review` | Approve/reject digest |

</details>

<details>
<summary><b>Dashboard</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/overview` | Network KPIs |
| GET | `/api/dashboard/search` | Global search |
| GET | `/api/health` | Health check |

</details>

---

## 📌 Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Gemini function calling, not raw prompts | Constrains AI to pre-defined tools — prevents query injection |
| Server-side RBAC, not UI-only | Dealer tokens physically cannot access other dealers' data |
| SLA auto-calculation | Consistent SLA tracking without manual input |
| DRAFT → Approve for all AI output | Human-in-the-loop pattern for responsible AI |
| Simulated telemetry (transparent) | Real Montra vehicles have telematics; we model realistic SoH curves for demo |
| Keyword fallback router | App works without an API key — deterministic fallback exercises the same whitelist |

---

## 🗒 Portfolio Narrative

> Built **VoltPulse** for TI Clean Mobility's dealer and fleet operations context: a full-stack MERN console with RBAC-scoped access tracking dealer scorecards, battery SoH degradation, SLA-tracked service tickets, and warranty claims across 3 EV product lines and 5 regions. The AI layer uses Google Gemini's function calling against a fixed tool whitelist — the LLM cannot invent database queries. Digests and claim summaries stay DRAFT until human approval. Designed to demonstrate responsible AI-assisted development.

---

## 📄 License

MIT © 2026

---

<div align="center">

**Built with ☕ and ⚡ for TI Clean Mobility**

</div>
