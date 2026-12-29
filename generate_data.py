import pandas as pd
import random
from datetime import datetime, timedelta

random.seed(42)

products = {
    "Smartphone": ("Mobiles", 12000, 45000),
    "Tablet": ("Mobiles", 8000, 25000),
    "Sofa": ("Home", 10000, 40000),
    "Washing Machine": ("Home", 15000, 35000),
    "Milk": ("Dairy", 30, 80),
    "Cheese": ("Dairy", 100, 300),
    "Shoes": ("Fashion", 700, 4000),
    "Watch": ("Fashion", 500, 8000),
    "Printer": ("Electronics", 4000, 15000),
    "Camera": ("Electronics", 10000, 50000)
}

rows = []
start = datetime(2026, 11, 1)

for i in range(1, 75001):
    product = random.choice(list(products.keys()))
    category, low, high = products[product]
    quantity = random.randint(1, 5)
    price = random.randint(low, high)
    date = start + timedelta(
        days=random.randint(0, 29),
        hours=random.randint(0, 23)
    )

    rows.append([
        f"TXN{i:06d}",
        f"BR{random.randint(201, 220)}",
        f"CUST{random.randint(1000, 9999)}",
        product,
        category,
        quantity,
        price,
        date.strftime("%Y-%m-%d %H:%M:%S")
    ])

df = pd.DataFrame(rows, columns=[
    "transaction_id", "store_id", "customer_id",
    "product", "category", "quantity", "price", "timestamp"
])

df.to_csv("retail_sales.csv", index=False)
print("New dataset generated successfully!")
print("Total transactions:", len(df))
print(df.head())
