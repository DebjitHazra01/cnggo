# SMART CNG CONNECT
### GPS-Based CNG Station Finder with Real-Time Fuel Station Analytics
**Techotica 2026–27 | Group No. 30**

> **"Smarter Refuelling. Less Waiting. Better Driving."**

SMART CNG CONNECT is a full-stack web platform built for private CNG vehicle owners, commercial Ola/Uber and taxi drivers, fleet operators, and CNG station operators. It combines GPS-based station discovery, community crowd-sourced queue reporting, operator-confirmed updates, administrator station verification, and analytics dashboards.

---

## Key Features & Innovations

1. **CNG Station Finder (Interactive Map)**
   - GPS location detection via browser Geolocation API (with Mumbai corridor demo fallback).
   - Interactive OpenStreetMap / CARTO Dark Matter map via Leaflet (supports Mapbox via `VITE_MAPBOX_ACCESS_TOKEN`).
   - Search by station name, area, or city; filter by operational status (`open`, `low_pressure`, `maintenance`, `closed`) and radius.
   - One-tap turn-by-turn navigation links.
2. **Smart Station Discovery & Intelligent Recommendation**
   - Configurable recommendation scoring (`Balanced`, `Shortest Wait`, `Nearest Pump`) factoring distance, predicted wait time, operational status, verification, and data freshness.
3. **Community Verification & Data Freshness**
   - Clearly distinguishes **Operator Confirmed**, **Driver Reported**, and **Demo Seed** data.
   - Displays `Fresh`, `Aging`, or `Stale` indicators and automatically expires driver reports after 90 minutes.
   - Sample demo stations and sample historical charts are transparently labelled **DEMO DATA** / **DEMO ANALYTICS**.
4. **Queue Estimation Engine**
   - Combines non-expired weighted reports with historical demo baselines and explicitly labels waiting times as predictions.
5. **Offline-Friendly Caching**
   - Automatically caches fetched station lists in `localStorage` with last synchronization timestamps when connectivity drops.
6. **Role-Based Dashboards & Freemium Business Model**
   - **Driver Portal**: Nearby stations, favourites, recently viewed stations, and recent community reports.
   - **Station Operator Console**: Scoped strictly to authorized assigned stations; updates status, dispensers, hours, and queue info; validates/flags driver reports.
   - **Administrator Dashboard**: Approves/rejects station verification requests, manages users, and monitors platform listings.
   - **Freemium Plans**: Free essential search/navigation + Razorpay-ready demonstration upgrade flow for Premium Analytics (final commercial pricing TBD).
7. **Future IoT Telemetry Interface**
   - Includes `GET /api/iot/telemetry-schema` and `sensor_connected` station flags prepared for future station hardware without fabricating live pressure or flow readings.

---

## System Architecture

```text
Driver / Operator / Admin
        |
        v
React + TypeScript + Vite + Tailwind CSS + Recharts + Leaflet
        |
        v
REST API (JWT Auth + RBAC)
        |
        v
Python Flask Backend
  |-- Authentication & Authorization (PyJWT + Werkzeug)
  |-- Station Management & Geo Recommendation Engine
  |-- Driver Reporting & Expiration Engine
  |-- Analytics & Subscription Services
        |
        v
SQLAlchemy ORM (SQLite local dev / PostgreSQL-ready via DATABASE_URL)
```

---

## Project Structure

```text
smart-cng-connect/
├── backend/
│   ├── routes/
│   │   ├── admin.py
│   │   ├── analytics.py
│   │   ├── auth.py
│   │   ├── operator.py
│   │   ├── reports.py
│   │   ├── stations.py
│   │   └── subscriptions.py
│   ├── tests/
│   │   └── test_api.py
│   ├── utils/
│   │   ├── auth.py
│   │   └── geo.py
│   ├── .env.example
│   ├── app.py
│   ├── config.py
│   ├── extensions.py
│   ├── models.py
│   ├── requirements.txt
│   └── seed.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```

---

## Local Setup & Running

### 1. Backend Setup (Python Flask)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Install dependencies:
python -m pip install -r requirements.txt
# Copy environment variables:
copy .env.example .env
# Start Flask API (auto-creates SQLite DB and seeds demo data):
python app.py
```
Backend runs at `http://localhost:5000`.

Run backend automated tests:
```bash
pytest tests/test_api.py -v
```

### 2. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Frontend runs at `http://localhost:5173` and proxies `/api` to `http://localhost:5000`.

### 3. Pre-Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Driver (Free Tier) | `driver@smartcng.demo` | `Driver@123` |
| Driver (Premium Demo) | `premium@smartcng.demo` | `Premium@123` |
| Station Operator | `operator@smartcng.demo` | `Operator@123` |
| Administrator | `admin@smartcng.demo` | `Admin@123` |

---

## PostgreSQL Migration & Live Deployment

### Single-Service Live Deployment (Render / Railway / Docker)
Flask is configured to serve the compiled React production bundle (`frontend/dist`) directly, so you can deploy **both frontend and backend on one live URL** with zero CORS configuration:

1. Push this folder (`smart-cng-connect`) to a GitHub repository.
2. On **Render.com**, click **New → Blueprint** (uses `render.yaml`) or **New → Web Service**:
   - **Build Command**: `cd frontend && npm ci && npm run build && cd ../backend && pip install -r requirements.txt`
   - **Start Command**: `cd backend && gunicorn app:app --bind 0.0.0.0:$PORT --workers 2`
3. Add Environment Variables in your host dashboard:
   - `SECRET_KEY` & `JWT_SECRET_KEY` (strong random strings)
   - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`
   - `DATABASE_URL` (optional PostgreSQL connection URI; `postgres://` and `postgresql://` are automatically normalized to `postgresql+pg8000://`)

### Quick Local Public Demo URL (Temporary)
Build the frontend (`cd frontend && npm run build`), run Flask (`cd backend && python app.py`), and expose port `5000`:
```bash
npx localtunnel --port 5000
```
