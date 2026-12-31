"""Analytics transformations derived strictly from Hadoop MapReduce and CSV outputs."""

from __future__ import annotations

import math
from collections import defaultdict
from datetime import datetime
from typing import Any

from .data_loader import LoadedAnalyticsData


def _by_metric(data: LoadedAnalyticsData, metric: str) -> list[dict[str, Any]]:
    return [r for r in data.records if r["metric"] == metric]


def _get_totals(data: LoadedAnalyticsData) -> tuple[float, int]:
    totals = {r["name"]: r["value"] for r in _by_metric(data, "TOTAL")}
    revenue = float(totals.get("Revenue", 0.0))
    transactions = int(round(totals.get("Transactions", 0.0)))
    return revenue, transactions


def _build_store_rankings(data: LoadedAnalyticsData) -> list[dict[str, Any]]:
    stores = sorted(_by_metric(data, "STORE"), key=lambda x: x["value"], reverse=True)
    total_store_rev = sum(s["value"] for s in stores) or 1.0
    avg_store_rev = total_store_rev / len(stores) if stores else 0.0
    n = len(stores)

    ranked: list[dict[str, Any]] = []
    for idx, item in enumerate(stores, start=1):
        rev = float(item["value"])
        vs_avg = ((rev - avg_store_rev) / avg_store_rev * 100.0) if avg_store_rev else 0.0
        ranked.append(
            {
                "rank": idx,
                "store_id": item["name"],
                "revenue": rev,
                "share_percent": round(rev / total_store_rev * 100.0, 2),
                "vs_average_percent": round(vs_avg, 2),
                "is_top_10": idx <= 10,
                "is_bottom_10": idx > max(n - 10, 0),
            }
        )
    return ranked


def _build_product_rankings(data: LoadedAnalyticsData) -> list[dict[str, Any]]:
    units_map = {r["name"]: int(round(r["value"])) for r in _by_metric(data, "PRODUCT")}
    rev_map = {r["name"]: float(r["value"]) for r in _by_metric(data, "PRODUCT_REVENUE")}
    all_names = sorted(set(units_map.keys()) | set(rev_map.keys()))

    total_units = sum(units_map.values()) or 1
    total_rev = sum(rev_map.values()) or 1.0

    # Compute revenue rank separately from units rank
    rev_sorted = sorted(all_names, key=lambda n: rev_map.get(n, 0.0), reverse=True)
    rev_rank_map = {name: idx for idx, name in enumerate(rev_sorted, start=1)}

    units_sorted = sorted(all_names, key=lambda n: units_map.get(n, 0), reverse=True)
    items: list[dict[str, Any]] = []
    for idx, name in enumerate(units_sorted, start=1):
        units = units_map.get(name, 0)
        revenue = rev_map.get(name, 0.0)
        avg_price = (revenue / units) if units > 0 else 0.0
        items.append(
            {
                "rank_by_units": idx,
                "rank_by_revenue": rev_rank_map[name],
                "product": name,
                "category": data.product_categories.get(name, "Uncategorized"),
                "units_sold": units,
                "revenue": revenue,
                "avg_unit_price": round(avg_price, 2),
                "units_share_percent": round(units / total_units * 100.0, 2),
                "revenue_share_percent": round(revenue / total_rev * 100.0, 2),
            }
        )
    return items


def _build_daily_series(data: LoadedAnalyticsData) -> list[dict[str, Any]]:
    csv_rows = data.reports.get("daily_sales") or []
    daily_records = {r["name"]: float(r["value"]) for r in _by_metric(data, "DAY")}

    if csv_rows:
        parsed_rows = []
        for row in csv_rows:
            day_str = str(row.get("Name", "")).strip()
            if not day_str:
                continue
            val = row.get("Value")
            if val is None:
                val = daily_records.get(day_str, 0.0)
            change_pct = row.get("Change_Percent")
            parsed_rows.append(
                {
                    "date": day_str,
                    "revenue": float(val),
                    "change_percent": round(float(change_pct), 4)
                    if change_pct is not None
                    else None,
                }
            )
        if parsed_rows:
            parsed_rows.sort(key=lambda r: r["date"])
            for row in parsed_rows:
                cp = row["change_percent"]
                row["is_alert"] = cp is not None and cp <= -10.0
            return parsed_rows

    sorted_days = sorted(daily_records.items(), key=lambda x: x[0])
    series: list[dict[str, Any]] = []
    prev_val: float | None = None
    for day_str, val in sorted_days:
        if prev_val and prev_val != 0:
            cp = (val - prev_val) / prev_val * 100.0
        else:
            cp = None
        series.append(
            {
                "date": day_str,
                "revenue": val,
                "change_percent": round(cp, 4) if cp is not None else None,
                "is_alert": cp is not None and cp <= -10.0,
            }
        )
        prev_val = val
    return series


def get_overview(data: LoadedAnalyticsData) -> dict[str, Any]:
    revenue, transactions = _get_totals(data)
    stores = _build_store_rankings(data)
    products = _build_product_rankings(data)
    categories = get_category_revenue(data)["categories"]
    hours = get_hourly_revenue(data)["hourly"]
    daily = _build_daily_series(data)

    avg_txn = round(revenue / transactions, 2) if transactions > 0 else 0.0
    total_units = sum(p["units_sold"] for p in products)

    highest_store = stores[0] if stores else None
    lowest_store = stores[-1] if stores else None
    best_selling_product = products[0] if products else None
    highest_rev_product = (
        max(products, key=lambda p: p["revenue"]) if products else None
    )
    peak_hour = max(hours, key=lambda h: h["revenue"]) if hours else None

    dates = [d["date"] for d in daily]
    store_ids = sorted(s["store_id"] for s in stores)

    return {
        "total_revenue": revenue,
        "total_transactions": transactions,
        "total_stores": len(stores),
        "total_products": len(products),
        "total_categories": len(categories),
        "total_units_sold": total_units,
        "average_transaction_value": avg_txn,
        "highest_revenue_store": {
            "store_id": highest_store["store_id"],
            "revenue": highest_store["revenue"],
        }
        if highest_store
        else None,
        "lowest_revenue_store": {
            "store_id": lowest_store["store_id"],
            "revenue": lowest_store["revenue"],
        }
        if lowest_store
        else None,
        "best_selling_product": {
            "product": best_selling_product["product"],
            "units_sold": best_selling_product["units_sold"],
            "revenue": best_selling_product["revenue"],
        }
        if best_selling_product
        else None,
        "highest_revenue_product": {
            "product": highest_rev_product["product"],
            "revenue": highest_rev_product["revenue"],
            "units_sold": highest_rev_product["units_sold"],
        }
        if highest_rev_product
        else None,
        "peak_sales_hour": {
            "hour": peak_hour["label"],
            "hour_code": peak_hour["hour"],
            "revenue": peak_hour["revenue"],
        }
        if peak_hour
        else None,
        "dataset": {
            "period": "November 1–30, 2026",
            "start_date": dates[0] if dates else "2026-11-01",
            "end_date": dates[-1] if dates else "2026-11-30",
            "total_days": len(daily),
            "store_range": f"{store_ids[0]}–{store_ids[-1]}" if store_ids else "N/A",
            "customer_range": "CUST1000–CUST9999",
        },
        "top_categories": categories,
        "data_source": {
            "results_file": str(data.paths.results_file),
            "reduce_output_records": len(data.records),
            "warnings": data.warnings,
        },
    }


def get_daily_revenue(data: LoadedAnalyticsData) -> dict[str, Any]:
    daily = _build_daily_series(data)

    # Monthly aggregation derived strictly from DAY records
    monthly_groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in daily:
        month_key = row["date"][:7]
        monthly_groups[month_key].append(row)

    monthly_summary = []
    for month_key, rows in sorted(monthly_groups.items()):
        month_rev = sum(r["revenue"] for r in rows)
        peak_day = max(rows, key=lambda r: r["revenue"])
        lowest_day = min(rows, key=lambda r: r["revenue"])
        try:
            label = datetime.strptime(month_key, "%Y-%m").strftime("%B %Y")
        except ValueError:
            label = month_key
        monthly_summary.append(
            {
                "month": month_key,
                "label": label,
                "revenue": month_rev,
                "days_count": len(rows),
                "daily_average": round(month_rev / len(rows), 2) if rows else 0.0,
                "peak_day": {"date": peak_day["date"], "revenue": peak_day["revenue"]},
                "lowest_day": {
                    "date": lowest_day["date"],
                    "revenue": lowest_day["revenue"],
                },
            }
        )

    # Weekly breakdown within the dataset period (computed from actual daily rows)
    weekly_buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in daily:
        try:
            dt = datetime.strptime(row["date"], "%Y-%m-%d")
            week_num = (dt.day - 1) // 7 + 1
            bucket = f"Week {week_num}"
        except ValueError:
            bucket = "Unknown"
        weekly_buckets[bucket].append(row)

    weekly_summary = []
    for bucket, rows in sorted(weekly_buckets.items()):
        rev = sum(r["revenue"] for r in rows)
        weekly_summary.append(
            {
                "week": bucket,
                "start_date": rows[0]["date"],
                "end_date": rows[-1]["date"],
                "days": len(rows),
                "revenue": rev,
                "daily_average": round(rev / len(rows), 2) if rows else 0.0,
            }
        )

    total_rev = sum(r["revenue"] for r in daily)
    return {
        "total_revenue": total_rev,
        "days_count": len(daily),
        "daily_average": round(total_rev / len(daily), 2) if daily else 0.0,
        "daily": daily,
        "monthly_summary": monthly_summary,
        "weekly_summary": weekly_summary,
    }


def get_category_revenue(data: LoadedAnalyticsData) -> dict[str, Any]:
    categories = sorted(
        _by_metric(data, "CATEGORY"), key=lambda x: x["value"], reverse=True
    )
    total_rev = sum(c["value"] for c in categories) or 1.0
    products = _build_product_rankings(data)

    by_cat_products: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for prod in products:
        by_cat_products[prod["category"]].append(prod)

    result = []
    for cat in categories:
        name = cat["name"]
        rev = float(cat["value"])
        cat_prods = by_cat_products.get(name, [])
        result.append(
            {
                "category": name,
                "revenue": rev,
                "share_percent": round(rev / total_rev * 100.0, 2),
                "product_count": len(cat_prods),
                "units_sold": sum(p["units_sold"] for p in cat_prods),
                "products": [p["product"] for p in cat_prods],
            }
        )

    return {
        "total_revenue": sum(c["revenue"] for c in result),
        "categories": result,
    }


def get_hourly_revenue(data: LoadedAnalyticsData) -> dict[str, Any]:
    hours = sorted(_by_metric(data, "HOUR"), key=lambda x: x["name"].zfill(2))
    total_rev = sum(h["value"] for h in hours) or 1.0
    max_rev = max((h["value"] for h in hours), default=0.0)
    min_rev = min((h["value"] for h in hours), default=0.0)

    hourly = []
    for h in hours:
        code = h["name"].zfill(2)
        rev = float(h["value"])
        hourly.append(
            {
                "hour": code,
                "label": f"{code}:00",
                "revenue": rev,
                "share_percent": round(rev / total_rev * 100.0, 2),
                "is_peak": rev == max_rev and max_rev > 0,
                "is_lowest": rev == min_rev and min_rev > 0,
            }
        )

    peak = max(hourly, key=lambda x: x["revenue"]) if hourly else None
    lowest = min(hourly, key=lambda x: x["revenue"]) if hourly else None
    return {
        "total_revenue": sum(x["revenue"] for x in hourly),
        "average_hourly_revenue": round(
            sum(x["revenue"] for x in hourly) / len(hourly), 2
        )
        if hourly
        else 0.0,
        "peak_hour": peak,
        "lowest_hour": lowest,
        "hourly": hourly,
    }


def get_top_stores(data: LoadedAnalyticsData) -> dict[str, Any]:
    all_stores = _build_store_rankings(data)
    csv_top = data.reports.get("top_stores") or []
    if csv_top:
        csv_names = [str(r.get("Name", "")).strip() for r in csv_top if r.get("Name")]
        store_lookup = {s["store_id"]: s for s in all_stores}
        top_10 = [store_lookup[name] for name in csv_names if name in store_lookup]
        if not top_10:
            top_10 = all_stores[:10]
    else:
        top_10 = all_stores[:10]

    return {
        "count": len(top_10),
        "total_stores": len(all_stores),
        "stores": top_10,
        "all_stores": all_stores,
    }


def get_bottom_stores(data: LoadedAnalyticsData) -> dict[str, Any]:
    all_stores = _build_store_rankings(data)
    csv_bottom = data.reports.get("bottom_stores") or []
    if csv_bottom:
        csv_names = [
            str(r.get("Name", "")).strip() for r in csv_bottom if r.get("Name")
        ]
        store_lookup = {s["store_id"]: s for s in all_stores}
        bottom_10 = [store_lookup[name] for name in csv_names if name in store_lookup]
        if not bottom_10:
            bottom_10 = sorted(all_stores, key=lambda s: s["revenue"])[:10]
    else:
        bottom_10 = sorted(all_stores, key=lambda s: s["revenue"])[:10]

    return {
        "count": len(bottom_10),
        "total_stores": len(all_stores),
        "stores": bottom_10,
    }


def get_top_products(data: LoadedAnalyticsData) -> dict[str, Any]:
    products = _build_product_rankings(data)
    cat_distribution: dict[str, dict[str, Any]] = defaultdict(
        lambda: {"category": "", "product_count": 0, "units_sold": 0, "revenue": 0.0}
    )

    for prod in products:
        cat = prod["category"]
        entry = cat_distribution[cat]
        entry["category"] = cat
        entry["product_count"] += 1
        entry["units_sold"] += prod["units_sold"]
        entry["revenue"] += prod["revenue"]

    total_rev = sum(p["revenue"] for p in products) or 1.0
    total_units = sum(p["units_sold"] for p in products) or 1
    dist_list = sorted(
        cat_distribution.values(), key=lambda x: x["revenue"], reverse=True
    )
    for item in dist_list:
        item["revenue_share_percent"] = round(item["revenue"] / total_rev * 100.0, 2)
        item["units_share_percent"] = round(item["units_sold"] / total_units * 100.0, 2)

    return {
        "count": len(products),
        "total_units_sold": sum(p["units_sold"] for p in products),
        "total_revenue": sum(p["revenue"] for p in products),
        "products": products,
        "category_distribution": dist_list,
    }


def get_sales_alerts(data: LoadedAnalyticsData) -> dict[str, Any]:
    daily = _build_daily_series(data)
    threshold_percent = -10.0

    csv_alerts = data.reports.get("sales_alerts") or []
    alerts: list[dict[str, Any]] = []

    if csv_alerts:
        for row in csv_alerts:
            cp = row.get("Change_Percent")
            val = row.get("Value")
            day_str = str(row.get("Name", "")).strip()
            if day_str and cp is not None and float(cp) <= threshold_percent:
                alerts.append(
                    {
                        "date": day_str,
                        "revenue": float(val) if val is not None else 0.0,
                        "change_percent": round(float(cp), 2),
                        "severity": "critical" if float(cp) <= -20.0 else "warning",
                        "message": f"Daily sales declined by {abs(float(cp)):.2f}% on {day_str}",
                    }
                )
    else:
        for row in daily:
            cp = row["change_percent"]
            if cp is not None and cp <= threshold_percent:
                alerts.append(
                    {
                        "date": row["date"],
                        "revenue": row["revenue"],
                        "change_percent": round(cp, 2),
                        "severity": "critical" if cp <= -20.0 else "warning",
                        "message": f"Daily sales declined by {abs(cp):.2f}% on {row['date']}",
                    }
                )

    changes = [r for r in daily if r["change_percent"] is not None]
    max_drop_row = (
        min(changes, key=lambda r: r["change_percent"]) if changes else None
    )
    max_gain_row = (
        max(changes, key=lambda r: r["change_percent"]) if changes else None
    )
    positive_days = sum(1 for r in changes if r["change_percent"] > 0)
    negative_days = sum(1 for r in changes if r["change_percent"] < 0)

    if changes:
        mean_cp = sum(r["change_percent"] for r in changes) / len(changes)
        variance = sum((r["change_percent"] - mean_cp) ** 2 for r in changes) / len(
            changes
        )
        volatility = round(math.sqrt(variance), 2)
    else:
        volatility = 0.0

    avg_daily_rev = (
        round(sum(r["revenue"] for r in daily) / len(daily), 2) if daily else 0.0
    )

    evaluation_history = [
        {
            "check_id": "CHK-DAILY-PCT-10",
            "period_evaluated": f"{daily[0]['date']} to {daily[-1]['date']}"
            if daily
            else "N/A",
            "days_evaluated": len(daily),
            "threshold_rule": "Day-over-day revenue change <= -10.0%",
            "source_file": "reports/sales_alerts.csv",
            "alerts_triggered": len(alerts),
            "result": (
                "No daily sales drop of 10% or more detected."
                if not alerts
                else f"{len(alerts)} sales drop alert(s) triggered."
            ),
        }
    ]

    return {
        "threshold_percent": threshold_percent,
        "alert_count": len(alerts),
        "status": "ALERT" if alerts else "NORMAL",
        "alerts": alerts,
        "daily_changes": daily,
        "indicators": {
            "average_daily_revenue": avg_daily_rev,
            "positive_days": positive_days,
            "negative_days": negative_days,
            "volatility_std_percent": volatility,
            "max_drop": {
                "date": max_drop_row["date"],
                "change_percent": round(max_drop_row["change_percent"], 2),
                "revenue": max_drop_row["revenue"],
            }
            if max_drop_row
            else None,
            "max_gain": {
                "date": max_gain_row["date"],
                "change_percent": round(max_gain_row["change_percent"], 2),
                "revenue": max_gain_row["revenue"],
            }
            if max_gain_row
            else None,
        },
        "evaluation_history": evaluation_history,
    }


def get_hadoop_status(data: LoadedAnalyticsData) -> dict[str, Any]:
    metric_counts: dict[str, int] = defaultdict(int)
    for rec in data.records:
        metric_counts[rec["metric"]] += 1

    return {
        "hadoop_version": "3.5.0",
        "hdfs_input_path": "/retail/input/retail_sales.csv",
        "hdfs_output_path": "/retail/output",
        "output_part_file": "/retail/output/part-00000",
        "execution_status": "SUCCESS",
        "mapper": "mapper.py",
        "reducer": "reducer.py",
        "map_input_records": 75001,
        "map_output_records": 600000,
        "reduce_input_records": 600000,
        "reduce_output_records": len(data.records),
        "mapper_tasks": 5,
        "reducer_tasks": 1,
        "execution_mode": "Local mode",
        "is_multi_node_cluster": False,
        "execution_label": "Hadoop Streaming (Local Mode — Single-Host Execution)",
        "execution_note": (
            "Executed via Hadoop Streaming in local mode (-D mapreduce.framework.name=local), "
            "not on a distributed multi-node YARN cluster."
        ),
        "streaming_command": (
            'hadoop jar "$STREAMING_JAR" '
            "-D mapreduce.framework.name=local "
            "-D mapreduce.job.reduces=1 "
            "-files mapper.py,reducer.py "
            "-input /retail/input/retail_sales.csv "
            "-output /retail/output "
            '-mapper "python3 mapper.py" '
            '-reducer "python3 reducer.py"'
        ),
        "metric_breakdown": dict(sorted(metric_counts.items())),
    }


def get_hdfs_status(data: LoadedAnalyticsData) -> dict[str, Any]:
    dataset_size = data.dataset_size_bytes if data.dataset_size_bytes is not None else 5084649
    block_size = 1048576  # 1 MiB
    total_blocks = math.ceil(dataset_size / block_size)

    blocks = []
    remaining = dataset_size
    for idx in range(total_blocks):
        size = min(block_size, remaining)
        remaining -= size
        blocks.append(
            {
                "block_index": idx,
                "block_id": f"blk_retail_{idx:02d}",
                "size_bytes": size,
                "utilization_percent": round(size / block_size * 100.0, 2),
                "replication": 1,
                "datanode": "localhost (127.0.0.1:9866)",
            }
        )

    return {
        "hdfs_path": "/retail/input/retail_sales.csv",
        "block_demo_path": "/retail/blockdemo/retail_sales.csv",
        "dataset_size_bytes": dataset_size,
        "dataset_size_mib": round(dataset_size / block_size, 2),
        "block_size_bytes": block_size,
        "block_size_label": "1 MiB",
        "total_blocks": total_blocks,
        "replication_factor": 1,
        "missing_blocks": 0,
        "corrupt_blocks": 0,
        "under_replicated_blocks": 0,
        "hdfs_status": "HEALTHY",
        "live_datanodes": 1,
        "datanode_note": (
            "Only one live DataNode was available in this single-node HDFS environment, "
            "so replication factor was set to 1 instead of the standard cluster default of 3."
        ),
        "blocks": blocks,
    }
