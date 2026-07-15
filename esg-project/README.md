# Codeless Configuration ESG Dashboard

**TEB3012 Final Year Project II**
**Student:** Maryam Khadeejah binti Zamri (22002567)
**Supervisor:** Ts. Dr. Ooi Boon Yaik
**University:** Universiti Teknologi PETRONAS (UTP)

---

## Project Overview

A codeless configuration ESG (Environmental, Social, Governance) dashboard system that allows non-technical users to input, configure, visualize, and analyse ESG data without writing any code. AI-powered features include automated bill reading, narrative insights, predictive flagging, and one-click board report generation.

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React.js |
| Backend | Node.js + Express.js |
| Visualization | Chart.js |
| Database (planned) | MongoDB |
| AI Engine | Google Gemini API (free tier) |

---

## Project Structure

```
esg-project/
├── backend/
│   ├── server.js            ← Node.js + Express API (7 routes)
│   ├── package.json
│   ├── .env                 ← Add your Gemini API key here
│   ├── .env.example         ← Template for .env
│   └── data/
│       └── esg_sample.json  ← Sample ESG dataset
└── frontend/
    ├── src/
    │   ├── App.jsx          ← Full React dashboard (all features)
    │   └── index.js
    ├── public/
    │   └── index.html
    └── package.json
```

---

## Setup Instructions

### Prerequisites
- Node.js installed (download from nodejs.org)
- VS Code installed
- A free Gemini API key (see below)

### Step 1 — Get Free Gemini API Key
1. Go to https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click **Create API Key**
4. Copy the key

### Step 2 — Add API Key to Project
1. Inside the `backend` folder, create a new file called `.env`
2. Add this line (replace with your actual key):
```
GEMINI_API_KEY=your-key-here
```
3. Save the file

### Step 3 — Start Backend
Open a terminal inside the `backend` folder and run:
```bash
npm install
npm run dev
```
You should see:
```
✅ Backend running → http://localhost:4000
   AI mode: LIVE (Gemini API connected)
```

### Step 4 — Start Frontend
Open a **second** terminal inside the `frontend` folder and run:
```bash
npm install
npm start
```
Browser opens automatically at http://localhost:3000

---

## Features

| Feature | Description |
|---------|-------------|
| AI Bill Reading | Upload electricity/water bills — AI extracts numbers automatically |
| Manual Data Entry | Spreadsheet-style editable table |
| CSV Upload | Upload existing spreadsheet data |
| ESG Category Selector | Full Environmental, Social, Governance metric library |
| Custom Metrics | Add any organization-specific metric without coding |
| KPI Cards | Auto-generated summary cards with On Target / Watch status |
| Trend Chart | Bar and Line chart, switchable |
| Comparison Chart | All metrics overlaid on one chart |
| Live Config Console | Real-time proof of codeless configuration layer |
| AI Narrative Insights | Plain-English analysis of past ESG performance |
| AI Predictive Flagging | Quantified warnings about future performance risks |
| Board Report Generator | Full formal ESG report, exportable as PDF |

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | /metrics | Returns list of available ESG metrics |
| GET | /dashboard | Returns data for selected metric |
| POST | /config | Saves user dashboard configuration |
| POST | /data/upload | Uploads user ESG dataset |
| POST | /ai/extract-bill | AI reads uploaded bill and extracts data |
| POST | /ai/insights | Generates narrative insights or predictions |
| POST | /ai/report | Generates formal ESG board report |

---

## Sample ESG Data Format (CSV)

```csv
month,Energy (MWh),Water (m³),Carbon Emissions (tCO2e),Safety Incidents,Compliance Score (%)
Jan,120,350,80,3,85
Feb,140,320,75,2,88
Mar,130,300,60,1,91
Apr,115,275,52,0,94
```

---

## References

- Few, S. (2006). Information Dashboard Design. O'Reilly Media.
- Alhamadi et al. (2022). User-centered challenges in dashboard design. IJHCI.
- React.js — https://react.dev
- Node.js — https://nodejs.org
- Chart.js — https://www.chartjs.org
- Google Gemini API — https://aistudio.google.com

