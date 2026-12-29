#!/usr/bin/env python3

import sys
import csv

reader = csv.reader(sys.stdin)

for row in reader:
    if len(row) < 8:
        continue

    if row[0] == "transaction_id":
        continue

    store = row[1]
    product = row[3]
    category = row[4]
    quantity = int(row[5])
    price = float(row[6])
    timestamp = row[7]

    revenue = quantity * price
    hour = timestamp[11:13]
    day = timestamp[:10]

    print(f"STORE|{store}\t{revenue}")
    print(f"PRODUCT|{product}\t{quantity}")
    print(f"PRODUCT_REVENUE|{product}\t{revenue}")
    print(f"CATEGORY|{category}\t{revenue}")
    print(f"HOUR|{hour}\t{revenue}")
    print(f"DAY|{day}\t{revenue}")
    print(f"TOTAL|Revenue\t{revenue}")
    print("TOTAL|Transactions\t1")
