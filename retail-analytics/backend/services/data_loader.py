"""Data-loading layer for Hadoop MapReduce outputs and generated CSV reports."""

from __future__ import annotations

import csv
import json
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


class DataSourceError(RuntimeError):
    """Raised when required Hadoop output or analytics files cannot be loaded."""


@dataclass(frozen=True)
class DataPaths:
    """Resolved file locations for Hadoop output, CSV reports, and raw dataset."""

    project_root: Path
    original_root: Path
    data_dir: Path
    results_file: Path
    reports_dir: Path
    raw_dataset_file: Path | None
    product_categories_file: Path | None


@dataclass
class LoadedAnalyticsData:
    """Parsed Hadoop MapReduce records, CSV reports, and provenance metadata."""

    records: list[dict[str, Any]]
    reports: dict[str, list[dict[str, Any]]]
    product_categories: dict[str, str]
    dataset_size_bytes: int | None
    paths: DataPaths
    warnings: list[str] = field(default_factory=list)


def resolve_data_paths() -> DataPaths:
    """Resolve data file paths, preferring live original outputs with exported fallback."""
    backend_dir = Path(__file__).resolve().parent.parent
    project_root = backend_dir.parent
    original_root = project_root.parent
    if os.getenv("RETAIL_DATA_DIR"):
        default_data_dir = Path(os.environ["RETAIL_DATA_DIR"])
    elif (project_root / "data" / "part-00000").exists():
        default_data_dir = project_root / "data"
    else:
        default_data_dir = backend_dir / "data"

    env_results = os.getenv("RETAIL_RESULTS_FILE")
    if env_results:
        results_file = Path(env_results)
    elif (original_root / "results" / "part-00000").exists():
        results_file = original_root / "results" / "part-00000"
    else:
        results_file = default_data_dir / "part-00000"

    env_reports = os.getenv("RETAIL_REPORTS_DIR")
    if env_reports:
        reports_dir = Path(env_reports)
    elif (original_root / "reports").exists():
        reports_dir = original_root / "reports"
    else:
        reports_dir = default_data_dir

    raw_candidate = original_root / "retail_sales.csv"
    raw_dataset_file = raw_candidate if raw_candidate.exists() else None

    cat_candidate = default_data_dir / "product_categories.json"
    product_categories_file = cat_candidate if cat_candidate.exists() else None

    return DataPaths(
        project_root=project_root,
        original_root=original_root,
        data_dir=default_data_dir,
        results_file=results_file,
        reports_dir=reports_dir,
        raw_dataset_file=raw_dataset_file,
        product_categories_file=product_categories_file,
    )


def parse_mapreduce_output(results_path: Path) -> tuple[list[dict[str, Any]], list[str]]:
    """Parse Hadoop Streaming key-value output (Metric|Name\\tValue)."""
    if not results_path.exists():
        raise DataSourceError(f"Hadoop MapReduce output file not found: {results_path}")

    try:
        content = results_path.read_text(encoding="utf-8")
    except OSError as exc:
        raise DataSourceError(f"Unable to read MapReduce output file: {exc}") from exc

    records: list[dict[str, Any]] = []
    warnings: list[str] = []

    for line_num, raw_line in enumerate(content.splitlines(), start=1):
        stripped = raw_line.strip()
        if not stripped:
            continue

        if "\t" in stripped:
            key, value_str = stripped.rsplit("\t", 1)
        else:
            parts = stripped.rsplit(maxsplit=1)
            if len(parts) != 2:
                warnings.append(f"Skipped malformed MapReduce line {line_num}: {stripped}")
                continue
            key, value_str = parts

        if "|" not in key:
            warnings.append(f"Skipped line {line_num} without metric separator '|': {key}")
            continue

        metric, name = key.split("|", 1)
        try:
            numeric_value = float(value_str)
        except ValueError:
            warnings.append(f"Skipped non-numeric value at line {line_num}: {value_str}")
            continue

        records.append(
            {
                "metric": metric.strip(),
                "name": name.strip(),
                "value": numeric_value,
            }
        )

    if not records:
        raise DataSourceError(f"No valid MapReduce records found in {results_path}")

    return records, warnings


def parse_csv_report(csv_path: Path) -> tuple[list[dict[str, Any]], str | None]:
    """Read a CSV report safely, returning parsed rows and an optional warning."""
    if not csv_path.exists():
        return [], f"Report file missing, falling back to MapReduce output: {csv_path.name}"

    try:
        with csv_path.open("r", encoding="utf-8", newline="") as handle:
            reader = csv.DictReader(handle)
            if not reader.fieldnames:
                return [], f"CSV report has no header row: {csv_path.name}"

            rows: list[dict[str, Any]] = []
            for row in reader:
                cleaned: dict[str, Any] = {}
                for k, v in row.items():
                    if k is None:
                        continue
                    val = v.strip() if isinstance(v, str) else v
                    if k in {"Value", "Change_Percent"}:
                        if val == "" or val is None:
                            cleaned[k] = None
                        else:
                            try:
                                cleaned[k] = float(val)
                            except ValueError:
                                cleaned[k] = None
                    else:
                        cleaned[k] = val
                if cleaned:
                    rows.append(cleaned)
            return rows, None
    except (OSError, csv.Error) as exc:
        return [], f"Unable to parse CSV report {csv_path.name}: {exc}"


def extract_product_categories(
    raw_dataset_file: Path | None,
    product_categories_file: Path | None,
    expected_products: set[str],
) -> tuple[dict[str, str], list[str]]:
    """Derive product -> category mapping from retail_sales.csv or cached JSON."""
    warnings: list[str] = []
    mapping: dict[str, str] = {}

    if raw_dataset_file and raw_dataset_file.exists():
        try:
            with raw_dataset_file.open("r", encoding="utf-8", newline="") as handle:
                reader = csv.reader(handle)
                header = next(reader, None)
                if header and len(header) >= 5:
                    for row in reader:
                        if len(row) < 5:
                            continue
                        prod = row[3].strip()
                        cat = row[4].strip()
                        if prod and cat and prod not in mapping:
                            mapping[prod] = cat
                            if expected_products and expected_products.issubset(mapping.keys()):
                                break
        except (OSError, csv.Error) as exc:
            warnings.append(f"Could not read raw dataset for category mapping: {exc}")

    if (not mapping or (expected_products and not expected_products.issubset(mapping.keys()))) and product_categories_file and product_categories_file.exists():
        try:
            cached = json.loads(product_categories_file.read_text(encoding="utf-8"))
            if isinstance(cached, dict):
                for k, v in cached.items():
                    mapping.setdefault(str(k), str(v))
        except (OSError, json.JSONDecodeError) as exc:
            warnings.append(f"Could not read product_categories.json: {exc}")

    return mapping, warnings


def load_all_analytics_data() -> LoadedAnalyticsData:
    """Load MapReduce output, CSV reports, and dataset metadata from disk."""
    paths = resolve_data_paths()
    records, warnings = parse_mapreduce_output(paths.results_file)

    expected_products = {
        r["name"] for r in records if r["metric"] in {"PRODUCT", "PRODUCT_REVENUE"}
    }

    report_names = [
        "top_stores",
        "bottom_stores",
        "top_products",
        "daily_sales",
        "sales_alerts",
    ]
    reports: dict[str, list[dict[str, Any]]] = {}

    for report_name in report_names:
        candidate = paths.reports_dir / f"{report_name}.csv"
        if not candidate.exists() and paths.data_dir != paths.reports_dir:
            candidate = paths.data_dir / f"{report_name}.csv"
        rows, warning = parse_csv_report(candidate)
        reports[report_name] = rows
        if warning:
            warnings.append(warning)

    product_categories, cat_warnings = extract_product_categories(
        paths.raw_dataset_file,
        paths.product_categories_file,
        expected_products,
    )
    warnings.extend(cat_warnings)

    dataset_size_bytes: int | None = None
    if paths.raw_dataset_file and paths.raw_dataset_file.exists():
        try:
            dataset_size_bytes = paths.raw_dataset_file.stat().st_size
        except OSError:
            dataset_size_bytes = None

    return LoadedAnalyticsData(
        records=records,
        reports=reports,
        product_categories=product_categories,
        dataset_size_bytes=dataset_size_bytes,
        paths=paths,
        warnings=warnings,
    )
