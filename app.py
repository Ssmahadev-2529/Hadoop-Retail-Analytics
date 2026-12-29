import streamlit as st
import pandas as pd
import plotly.express as px
from pathlib import Path

st.set_page_config(
    page_title="Retail Intelligence",
    page_icon="📊",
    layout="wide"
)

st.title("📊 Retail Intelligence Dashboard")
st.caption("Hadoop MapReduce Powered Retail Analytics | Experiment 2")

BASE_DIR = Path(__file__).resolve().parent
RESULT_FILE = BASE_DIR / "results" / "part-00000"


@st.cache_data
def load_mapreduce_results(result_path: str) -> pd.DataFrame:
    """Load and parse Hadoop MapReduce key-value output from disk."""
    path = Path(result_path)
    records = []

    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped:
            continue

        try:
            key, value = stripped.rsplit("\t", 1)
        except ValueError:
            parts = stripped.rsplit(maxsplit=1)
            if len(parts) != 2:
                continue
            key, value = parts

        if "|" not in key:
            continue

        metric, name = key.split("|", 1)
        try:
            numeric_value = float(value)
        except ValueError:
            continue

        records.append({
            "Metric": metric,
            "Name": name,
            "Value": numeric_value
        })

    return pd.DataFrame(records, columns=["Metric", "Name", "Value"])


if not RESULT_FILE.exists():
    st.error(f"Hadoop result file not found: {RESULT_FILE.name}")
    st.stop()

try:
    df = load_mapreduce_results(str(RESULT_FILE))
except OSError as exc:
    st.error(f"Unable to read Hadoop result file: {exc}")
    st.stop()

if df.empty:
    st.error("No valid MapReduce analytics records found.")
    st.stop()


def get_data(metric):
    return df[df["Metric"] == metric].copy()


total = get_data("TOTAL")
stores = get_data("STORE")
products = get_data("PRODUCT")
categories = get_data("CATEGORY")
daily = get_data("DAY")
hourly = get_data("HOUR")

revenue_rows = total[total["Name"] == "Revenue"]
transaction_rows = total[total["Name"] == "Transactions"]
revenue = revenue_rows["Value"].sum() if not revenue_rows.empty else 0.0
transactions = int(transaction_rows["Value"].sum()) if not transaction_rows.empty else 0

c1, c2, c3, c4 = st.columns(4)
c1.metric("Total Revenue", f"₹{revenue:,.0f}")
c2.metric("Transactions", f"{transactions:,}")
c3.metric("Stores", len(stores))
c4.metric("Products", len(products))

st.divider()

left, right = st.columns(2)

with left:
    st.subheader("Category-wise Revenue")
    if not categories.empty:
        fig = px.pie(
            categories,
            names="Name",
            values="Value",
            hole=0.45
        )
        st.plotly_chart(fig, width="stretch")
    else:
        st.info("No category revenue records available.")

with right:
    st.subheader("Top 10 Products")
    if not products.empty:
        top = products.nlargest(10, "Value")
        fig = px.bar(
            top.sort_values("Value"),
            x="Value",
            y="Name",
            orientation="h",
            text_auto=True
        )
        st.plotly_chart(fig, width="stretch")
    else:
        st.info("No product records available.")

st.subheader("Daily Revenue Trend")
if not daily.empty:
    daily["Name"] = pd.to_datetime(daily["Name"], errors="coerce")
    daily = daily.dropna(subset=["Name"]).sort_values("Name")
    fig = px.line(
        daily,
        x="Name",
        y="Value",
        markers=True
    )
    st.plotly_chart(fig, width="stretch")
else:
    st.info("No daily revenue records available.")

st.subheader("Hourly Sales Analysis")
if not hourly.empty:
    hourly["Hour"] = hourly["Name"].astype(str).str.zfill(2)
    hourly = hourly.sort_values("Hour")
    fig = px.bar(hourly, x="Hour", y="Value")
    st.plotly_chart(fig, width="stretch")
else:
    st.info("No hourly sales records available.")

st.subheader("Store Performance")
if not stores.empty:
    st.dataframe(
        stores.sort_values("Value", ascending=False),
        width="stretch"
    )
else:
    st.info("No store performance records available.")

st.subheader("Hadoop Processing Information")

h1, h2, h3 = st.columns(3)
h1.metric("Map Input Records", "75,001")
h2.metric("Reduce Output Records", len(df))
h3.metric("HDFS Blocks", "5")

st.success("Retail analytics dashboard loaded successfully.")
