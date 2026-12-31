"""FastAPI backend exposing Hadoop MapReduce retail analytics endpoints."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from services.analytics_service import (
    get_bottom_stores,
    get_category_revenue,
    get_daily_revenue,
    get_hadoop_status,
    get_hdfs_status,
    get_hourly_revenue,
    get_overview,
    get_sales_alerts,
    get_top_products,
    get_top_stores,
)
from services.data_loader import DataSourceError, LoadedAnalyticsData, load_all_analytics_data

app = FastAPI(
    title="Retail Big Data Analytics API",
    description="REST API serving analytics parsed from Hadoop MapReduce outputs and CSV reports.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _load_or_503() -> LoadedAnalyticsData:
    try:
        return load_all_analytics_data()
    except DataSourceError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Unexpected error loading analytics data: {exc}"
        ) from exc


@app.get("/api/health")
def health_check() -> dict[str, object]:
    data = _load_or_503()
    return {
        "status": "ok",
        "records_loaded": len(data.records),
        "results_file": str(data.paths.results_file),
        "warnings": data.warnings,
    }


@app.get("/api/overview")
def overview() -> dict[str, object]:
    return get_overview(_load_or_503())


@app.get("/api/revenue/daily")
def revenue_daily() -> dict[str, object]:
    return get_daily_revenue(_load_or_503())


@app.get("/api/revenue/category")
def revenue_category() -> dict[str, object]:
    return get_category_revenue(_load_or_503())


@app.get("/api/revenue/hourly")
def revenue_hourly() -> dict[str, object]:
    return get_hourly_revenue(_load_or_503())


@app.get("/api/stores/top")
def stores_top() -> dict[str, object]:
    return get_top_stores(_load_or_503())


@app.get("/api/stores/bottom")
def stores_bottom() -> dict[str, object]:
    return get_bottom_stores(_load_or_503())


@app.get("/api/products/top")
def products_top() -> dict[str, object]:
    return get_top_products(_load_or_503())


@app.get("/api/sales/alerts")
def sales_alerts() -> dict[str, object]:
    return get_sales_alerts(_load_or_503())


@app.get("/api/hadoop/status")
def hadoop_status() -> dict[str, object]:
    return get_hadoop_status(_load_or_503())


@app.get("/api/hdfs/status")
def hdfs_status() -> dict[str, object]:
    return get_hdfs_status(_load_or_503())
