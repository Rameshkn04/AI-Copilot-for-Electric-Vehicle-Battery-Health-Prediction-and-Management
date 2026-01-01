import os
import pandas as pd
from tqdm import tqdm

# ✅ Adjust this path based on your actual folder location
DATA_DIR = "data/nasa"

all_data = []

for i in tqdm(range(1, 1001)):
    file_id = str(i).zfill(5)
    file_path = os.path.join(DATA_DIR, f"{file_id}.csv")

    if os.path.exists(file_path):
        try:
            df = pd.read_csv(file_path)
            df["file_id"] = file_id
            all_data.append(df)
        except Exception as e:
            print(f"⚠️ Error reading {file_id}.csv:", e)

if not all_data:
    print(f"❌ No CSV files found in {DATA_DIR}. Check your folder path.")
else:
    combined_df = pd.concat(all_data, ignore_index=True)
    combined_df.to_csv("EVBatteryData.csv", index=False)
    print(f"✅ Combined {len(all_data)} CSV files → EVBatteryData.csv created successfully!")
