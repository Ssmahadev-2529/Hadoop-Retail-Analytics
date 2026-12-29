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

RESULT_FILE = Path("results/part-00000")

if not RESULT_FILE.exists():
    st.error("Hadoop result file not found.")
    st.stop()

records = []

for line in RESULT_FILE.read_text().splitlines():
    if not line.strip():
        continue

    try:
        key, value = line.rsplit("\t", 1)
    except ValueError:
        key, value = line.rsplit(maxsplit=1)

    metric, name = key.split("|", 1)
    records.append({
        "Metric": metric,
        "Name": name,
        "Value": float(value)
    })

df = pd.DataFrame(records)

def get_data(metric):
    return df[df["Metric"] == metric].copy()

total = get_data("TOTAL")
stores = get_data("STORE")
products = get_data("PRODUCT")
categories = get_data("CATEGORY")
daily = get_data("DAY")
hourly = get_data("HOUR")

revenue = total["Value"].sum() if not total.empty else 0
transactions = 75000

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
        st.plotly_chart(fig, use_container_width=True)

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
        st.plotly_chart(fig, use_container_width=True)

st.subheader("Daily Revenue Trend")
if not daily.empty:
    daily["Name"] = pd.to_datetime(daily["Name"])
    daily = daily.sort_values("Name")
    fig = px.line(
        daily,
        x="Name",
        y="Value",
        markers=True
    )
    st.plotly_chart(fig, use_container_width=True)

st.subheader("Hourly Sales Analysis")
if not hourly.empty:
    hourly["Hour"] = hourly["Name"].astype(str).str.zfill(2)
    fig = px.bar(hourly, x="Hour", y="Value")
    st.plotly_chart(fig, use_container_width=True)

st.subheader("Store Performance")
if not stores.empty:
    st.dataframe(
        stores.sort_values("Value", ascending=False),
        use_container_width=True
    )

st.subheader("Hadoop Processing Information")

h1, h2, h3 = st.columns(3)
h1.metric("Map Input Records", "75,001")
h2.metric("Reduce Output Records", len(df))
h3.metric("HDFS Blocks", "5")

st.success("Retail analytics dashboard loaded successfully.")
