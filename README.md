# AgriSense AI (Zimbabwe & Global Agricultural Ecosystem)

> **AgriSense AI** is a comprehensive, intelligent agricultural management platform, AI decision support system, and farm business management system designed specifically for commercial and smallholder agriculture in Zimbabwe (Natural Agro-Ecological Regions I–V) and adaptable globally.

---

## 🌟 Key Features & Architectural Pillars

### 1. Database-Driven Single Source of Truth (PostgreSQL + PostGIS)
- **55+ Normalized Relational Tables:** Eliminates hardcoded mock data. All crop cycles, parcels, soil tests, machinery, workers, inventory, sales, expenses, and AI advisory logs live in PostgreSQL.
- **Geospatial Capabilities:** Native PostGIS boundary polygons, hectares calculation, centroid mapping, and field boundary coordinates.
- **ACID Transactions:** Interconnected workflows ensure that when a fertilizer or chemical is applied to a crop parcel, inventory levels automatically decrease, batch numbers are logged, and financial expenses are recorded in a single atomic transaction.

### 2. Proactive AI Chief Farm Manager & DeepSeek Agro-Assistant
- **Autonomous Chief Farm Manager:** Runs an automated daily analytical pipeline computing an estate **Farm Health Score (0–100%)**, identifying operational bottlenecks, scanning inventory reorder thresholds, and forecasting cash flow.
- **Fact-Grounded DeepSeek AI:** The conversational AI assistant queries live database facts (crop stages, weather forecast, soil pH, financial balance, machinery fuel) before generating advice—eliminating hallucinations.
- **Voice-Enabled Assistant:** Built-in web speech recognition and synthesis allows farm managers to verbally ask questions in the field (*"What is my highest-yielding parcel?"*, *"When is tobacco reaping scheduled?"*).

### 3. AI Computer Vision Crop Disease Detection
- **Multi-Crop Vision Model:** Analyzes field leaf photographs for Fall Armyworm (*Spodoptera frugiperda*), Maize Lethal Necrosis, Tomato Late Blight, Early Blight, Tobacco Mosaic Virus (TMV), and Brown Spot.
- **Actionable Diagnostics:** Delivers diagnosis confidence percentages, visible symptoms, organic remedies, and chemical treatment protocols with withholding periods.

### 4. GIS, Satellite NDVI & Weather Intelligence
- **Sentinel-2 MSI Satellite Monitoring:** Normalized Difference Vegetation Index (NDVI) monitoring across individual field parcels to track chlorophyll vigor, water stress, and canopy density over time.
- **Evapotranspiration & Irrigation (FAO-56 Penman-Monteith):** Daily ET₀ calculations dynamically advise pivot and drip run times based on temperature, relative humidity, solar radiation, and rainfall.

### 5. Multi-Currency Financial Management (USD & ZiG)
- **Official Dual-Currency Support:** Operates seamlessly in United States Dollars (USD) and Zimbabwe Gold (ZiG) at configurable exchange rates (default `1 USD = 28.50 ZiG`).
- **Immutable Transaction Records:** Historical transactions store both the primary transaction currency and the prevailing exchange rate at the timestamp of entry.
- **Privacy Shield:** One-click visual obfuscation toggle (`••••••`) in the user interface to safeguard sensitive financial, payroll, and revenue data when presenting screens to field workers or visitors.

### 6. Farm-to-Fork QR Traceability
- **Cryptographic Batch Verification:** Each harvest batch receives a unique SHA-256 batch token and printable QR code.
- **Public Traceability Portal:** Wholesalers, retail consumers, and export auditors can scan the QR code to verify the crop variety, field parcel, harvest date, cold chain warehouse, and food safety standards at `/traceability/:token` without requiring login credentials.

### 7. Zimbabwean Agro-Ecological Specialization
- **Natural Regions I through V:** Pre-configured climate and crop recommendations tailored to:
  - *Region I (Eastern Highlands):* Tea, coffee, macadamia, timber, deciduous fruit.
  - *Region II (Highveld / Mazowe / Harare):* Intensive grain, Virginia tobacco, horticulture, dairy.
  - *Region III (Midlands):* Semi-intensive livestock, sunflower, sorghum, drought-tolerant maize.
  - *Region IV & V (Lowveld / Matabeleland):* Extensive beef ranching, wildlife, drought-resistant small grains, sugarcane under irrigation.
- **TIMB Tobacco Auction Floors & GMB Floor Prices:** Live price tracking for tobacco grades and Grain Marketing Board statutory producer prices.

### 8. Offline-First PWA (IndexedDB + Service Worker)
- **Remote Farm Connectivity:** Full Progressive Web App (PWA) caching via Service Workers.
- **IndexedDB Sync Queue:** Field workers can record crop activities, livestock vaccinations, and harvest yields while offline in remote areas; transactions are queued locally and automatically synced with PostgreSQL when network connectivity is restored.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Leaflet / React-Leaflet, Chart.js, idb (IndexedDB), jsPDF, XLSX |
| **Backend** | Node.js, Express.js, TypeScript, PostGIS (`pg`), Multer, Winston, JSON Web Tokens (JWT), bcryptjs, node-cron |
| **Database** | PostgreSQL 18 with PostGIS extension enabled |
| **AI & Vision** | DeepSeek API integration + Fallback Deterministic Agro-Heuristic Engine |
| **PWA & Offline** | Web App Manifest, Service Worker Cache API, IndexedDB transaction store |

---

## 🚀 Quickstart & Setup Guide

### 1. Prerequisites
- **Node.js** v18+ and **npm** v9+
- **PostgreSQL** 14+ with **PostGIS** extension (`CREATE EXTENSION postgis;`)

### 2. Database Setup
Ensure PostgreSQL is running locally on port 5432. Create the database:
```sql
CREATE DATABASE agrisense_db;
\c agrisense_db;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### 3. Backend Configuration & Startup
Navigate to the `backend` directory:
```bash
cd backend
npm install
```

Configure your `.env` file (already preconfigured in `backend/.env`):
```env
PORT=5000
DATABASE_URL=postgresql://postgres@localhost:5432/agrisense_db
JWT_SECRET=agrisense_zimbabwe_secret_token_key_2026!
DEEPSEEK_API_KEY=your_deepseek_api_key_here
```

Run database migrations and seed data:
```bash
npm run db:migrate
npm run db:seed
```

Start the backend server:
```bash
npm run dev
```
The backend API is now live at `http://localhost:5000`.

### 4. Frontend Configuration & Startup
In a separate terminal, navigate to the `frontend` directory:
```bash
cd frontend
npm install
npm run dev
```
The frontend application is now running at `http://localhost:3000`.

---

## 👥 Demo User Accounts (Pre-Seeded)

All demo accounts share the password: `Password123!`

| Full Name | Role | Email | Permissions & Focus |
|---|---|---|---|
| **Farai Mandaza** | `farm_owner` | `owner@agrisense.co.zw` | Full system access, multi-currency financials, staff management, executive reports |
| **Tendai Moyo** | `farm_manager` | `manager@agrisense.co.zw` | Daily operations, crop cycles, livestock, machinery fleet, warehouse storage |
| **Kudzai Chitepo** | `field_worker` | `worker@agrisense.co.zw` | Task execution, activity logs, offline sync (restricted from financial data) |
| **Dr. Ruvimbo Zhou** | `extension_officer` | `agritex@agrisense.co.zw` | Agronomic recommendations, soil analysis, disease diagnosis, Agritex consultations |
| **Simba Nyathi** | `compliance_auditor` | `auditor@agrisense.co.zw` | Read-only audit access, food safety certifications, chemical withholding checks |

---

## 📊 Endpoints & Architecture Map

### API Architecture Highlights
- `POST /api/auth/login` – JWT authentication and role issuance.
- `GET /api/farms` & `GET /api/parcels` – GeoJSON boundaries and acreage metrics.
- `GET /api/crops/cycles` & `POST /api/crops/activities` – Crop stages and auto-deduction of inventory.
- `POST /api/disease/scan` – Multipart upload with computer vision diagnostics.
- `POST /api/ai/message` – Fact-grounded AI conversational assistance.
- `GET /api/chief-manager/briefing` – Proactive intelligence briefing and anomaly scoring.
- `GET /api/traceability/verify/:token` – Unauthenticated public food safety traceability endpoint.
- `GET /api/finance/overview` – Dual USD/ZiG cash flow, budget tracking, and expense breakdown.
- `POST /api/sync` – Offline transaction deduplication and atomic batch ingestion.

---

## 🔒 Security & Best Practices
- **No Client API Keys:** DeepSeek API keys and database credentials are fully isolated on the backend.
- **Role-Based Access Control (RBAC):** Field workers cannot query financial endpoints; auditors have read-only enforcement.
- **Rate-Limiting & Input Sanitization:** Prepared parameterized SQL queries protect against SQL injection.
- **Privacy Shield:** Client-side privacy masking prevents shoulder surfing during on-site farm walkthroughs.

---

## 📄 License
AgriSense AI is distributed under the MIT License. Developed for sustainable, data-driven agriculture in Zimbabwe and beyond.
