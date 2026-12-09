from pathlib import Path
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "data" / "telco_churn.csv"

df = pd.read_csv(DATA_PATH)


print("\n DATASET SHAPE:")
print(df.shape)

print("\n FIRST 5 RECORDS:")
print(df.head().to_string())

print("\n COLUMN NAMES:")
print(df.columns.tolist())

print("\n MISSING VALUES:")
print(df.isnull().sum().to_string())

print("\n CHURN DISTRIBUTION:")
print(df['Churn'].value_counts())

FEATURES = [
    "Contract",
    "tenure",
    "MonthlyCharges",
    "InternetService",  
]


print("\n SELECTED FEATURES:")
print(df[FEATURES + ["Churn"]].head().to_string())