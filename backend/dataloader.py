import os
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error
import joblib

# ------------------------
# CONFIGURATION
# ------------------------
DATA_DIR = "data/raw/archive/cleaned_data/data"
MODEL_PATH = "backend/model/battery_health_model.pkl"

def load_all_csvs(data_dir=DATA_DIR):
    """Loads all CSV files and merges into one DataFrame."""
    all_dataframes = []
    for root, _, files in os.walk(data_dir):
        for file in files:
            if file.endswith(".csv"):
                csv_path = os.path.join(root, file)
                try:
                    df = pd.read_csv(csv_path)
                    all_dataframes.append(df)
                except Exception as e:
                    print(f"❌ Error reading {file}: {e}")
    if not all_dataframes:
        raise FileNotFoundError(f"No CSVs found in {data_dir}")
    
    combined_df = pd.concat(all_dataframes, ignore_index=True)
    print(f"✅ Loaded {len(all_dataframes)} files with total {len(combined_df)} rows.")
    return combined_df


def preprocess_data(df):
    """Basic preprocessing — fill missing and select numeric columns."""
    df = df.dropna(axis=1, how='all')
    df = df.fillna(0)
    df = df.select_dtypes(include='number')  # only numeric columns
    return df


def train_model():
    df = load_all_csvs()
    df = preprocess_data(df)

    # Example: assume 'capacity' or 'SoH' is target if exists
    possible_targets = ['capacity', 'soh', 'State_of_Health']
    target_col = next((c for c in df.columns if c.lower() in possible_targets), None)

    if not target_col:
        raise ValueError("⚠️ Could not find a target column like 'SoH' or 'capacity' in dataset.")
    
    X = df.drop(columns=[target_col])
    y = df[target_col]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(n_estimators=200, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    print("✅ Training complete!")
    print(f"R2 Score: {r2_score(y_test, preds):.3f}")
    print(f"MAE: {mean_absolute_error(y_test, preds):.3f}")

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"💾 Model saved at {MODEL_PATH}")


def load_model():
    if not os.path.exists(MODEL_PATH):
        print("⚠️ Model not found — training a new one...")
        train_model()
    return joblib.load(MODEL_PATH)


def predict(input_dict):
    model = load_model()
    df_input = pd.DataFrame([input_dict])
    preds = model.predict(df_input)[0]
    return preds


if __name__ == "__main__":
    train_model()
