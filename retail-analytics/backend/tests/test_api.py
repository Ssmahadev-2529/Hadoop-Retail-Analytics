"""Tests verifying FastAPI endpoints against Hadoop MapReduce outputs."""

from __future__ import annotations

from pathlib import Path
import sys

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["records_loaded"] == 101


def test_overview_matches_hadoop_totals():
    res = client.get("/api/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["total_revenue"] == 3160732613.0
    assert data["total_transactions"] == 75000
    assert data["total_stores"] == 20
    assert data["total_products"] == 10
    assert abs(data["average_transaction_value"] - (3160732613.0 / 75000)) < 0.02
    assert data["highest_revenue_store"]["store_id"] == "BR214"
    assert data["highest_revenue_store"]["revenue"] == 162668725.0
    assert data["lowest_revenue_store"]["store_id"] == "BR209"
    assert data["lowest_revenue_store"]["revenue"] == 151339152.0
    assert data["best_selling_product"]["product"] == "Tablet"
    assert data["best_selling_product"]["units_sold"] == 22998
    assert data["peak_sales_hour"]["hour"] == "22:00"


def test_category_revenue_consistency():
    res = client.get("/api/revenue/category")
    assert res.status_code == 200
    data = res.json()
    by_cat = {c["category"]: c["revenue"] for c in data["categories"]}
    assert by_cat == {
        "Home": 1106911581.0,
        "Mobiles": 1012650197.0,
        "Electronics": 885640377.0,
        "Fashion": 149799271.0,
        "Dairy": 5731187.0,
    }
    assert sum(by_cat.values()) == 3160732613.0


def test_daily_and_hourly_totals_match_revenue():
    daily_res = client.get("/api/revenue/daily")
    hourly_res = client.get("/api/revenue/hourly")
    assert daily_res.status_code == 200
    assert hourly_res.status_code == 200
    daily = daily_res.json()
    hourly = hourly_res.json()
    assert daily["days_count"] == 30
    assert daily["total_revenue"] == 3160732613.0
    assert len(hourly["hourly"]) == 24
    assert hourly["total_revenue"] == 3160732613.0
    assert hourly["peak_hour"]["hour"] == "22"


def test_store_and_product_rankings():
    top_stores = client.get("/api/stores/top").json()
    bottom_stores = client.get("/api/stores/bottom").json()
    top_products = client.get("/api/products/top").json()

    assert top_stores["count"] == 10
    assert top_stores["stores"][0]["store_id"] == "BR214"
    assert bottom_stores["count"] == 10
    assert bottom_stores["stores"][0]["store_id"] == "BR209"
    assert top_products["count"] == 10
    assert top_products["products"][0]["product"] == "Tablet"
    assert top_products["products"][0]["units_sold"] == 22998
    assert sum(p["revenue"] for p in top_products["products"]) == 3160732613.0


def test_sales_alerts_no_fake_alerts():
    res = client.get("/api/sales/alerts")
    assert res.status_code == 200
    data = res.json()
    assert data["alert_count"] == 0
    assert data["alerts"] == []
    assert data["status"] == "NORMAL"


def test_hadoop_and_hdfs_status():
    hadoop = client.get("/api/hadoop/status").json()
    hdfs = client.get("/api/hdfs/status").json()

    assert hadoop["hadoop_version"] == "3.5.0"
    assert hadoop["execution_mode"] == "Local mode"
    assert hadoop["is_multi_node_cluster"] is False
    assert hadoop["map_input_records"] == 75001
    assert hadoop["map_output_records"] == 600000
    assert hadoop["reduce_input_records"] == 600000
    assert hadoop["reduce_output_records"] == 101
    assert hadoop["mapper_tasks"] == 5

    assert hdfs["dataset_size_bytes"] == 5084649
    assert hdfs["block_size_label"] == "1 MiB"
    assert hdfs["total_blocks"] == 5
    assert hdfs["replication_factor"] == 1
    assert hdfs["missing_blocks"] == 0
    assert hdfs["corrupt_blocks"] == 0
    assert hdfs["under_replicated_blocks"] == 0
    assert hdfs["hdfs_status"] == "HEALTHY"
    assert hdfs["live_datanodes"] == 1


def test_missing_data_returns_503(monkeypatch, tmp_path):
    monkeypatch.setenv("RETAIL_RESULTS_FILE", str(tmp_path / "missing_part_00000"))
    res = client.get("/api/overview")
    assert res.status_code == 503
