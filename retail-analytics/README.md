# Retail Big Data Analytics Dashboard

Enterprise React + FastAPI analytics dashboard built for the **Retail Big Data Analytics Using Hadoop and MapReduce** project without modifying any existing Hadoop, HDFS, Python MapReduce, Streamlit, or backup files.

## Project Structure

```
retail-analytics/
├── backend/
│   ├── main.py                  # FastAPI REST API server
│   ├── requirements.txt         # Python dependencies
│   ├── services/
│   │   ├── data_loader.py       # Parser for Hadoop part-00000 & CSV reports
│   │   └── analytics_service.py # Business & Hadoop/HDFS telemetry builders
│   └── tests/
│       └── test_api.py          # Pytest verification against Hadoop output
├── frontend/
│   ├── public/data/             # Exported analytics files for offline fallback
│   ├── src/
│   │   ├── charts/              # Recharts visualization components
│   │   ├── components/          # KPI cards, badges, theme toggle, states
│   │   ├── layouts/             # Responsive enterprise sidebar layout
│   │   ├── pages/               # Overview, Revenue, Stores, Products, Monitoring, Hadoop/HDFS
│   │   ├── services/            # Axios API client, offline local parser, formatters
│   │   └── App.jsx
│   └── package.json
├── data/                        # Exported Hadoop MapReduce & CSV report files
└── README.md
```

## Data Sources

All metrics are parsed directly from the Hadoop Streaming MapReduce output and generated reports:

- `part-00000` (101 MapReduce reduce output records)
- `top_stores.csv`, `bottom_stores.csv`, `top_products.csv`, `daily_sales.csv`, `sales_alerts.csv`
- `product_categories.json` (product-to-category mapping extracted from `retail_sales.csv`)

When the FastAPI backend is unavailable, the React frontend automatically falls back to parsing the exported Hadoop files served from `/data/*` so no fake or hardcoded analytics are used.

## Running the Backend (FastAPI)

```powershell
cd retail-analytics\backend
.venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000 --reload
```

### API Endpoints

- `GET /api/health`
- `GET /api/overview`
- `GET /api/revenue/daily`
- `GET /api/revenue/category`
- `GET /api/revenue/hourly`
- `GET /api/stores/top`
- `GET /api/stores/bottom`
- `GET /api/products/top`
- `GET /api/sales/alerts`
- `GET /api/hadoop/status`
- `GET /api/hdfs/status`

## Running the Frontend (React + Vite)

```powershell
cd retail-analytics\frontend
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

## Testing

Backend tests:

```powershell
cd retail-analytics\backend
.venv\Scripts\pytest.exe -v
```

Frontend production build check:

```powershell
cd retail-analytics\frontend
npm run build
```
