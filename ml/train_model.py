from pathlib import Path 

import joblib 
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (

    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)

from sklearn.model_selection import train_test_split 
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "data" / "telco_churn.csv"
MODEL_DIR = PROJECT_ROOT / "ml" / "saved_models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_PATH)

FEATURES = [
    "Contract",
    "tenure",
    "MonthlyCharges",
    "InternetService",
]


target = "Churn"

X = df[FEATURES].copy()
Y= df[target].map({"No": 0, "Yes": 1})

if Y.isna().any():
    raise ValueError("Unexpected values found in Churn Column.")

Y = Y.astype(int)


categorical_features = ["Contract", "InternetService",]

numerical_features = ["tenure", "MonthlyCharges"]

X_train, X_test, Y_train, Y_test = train_test_split(
    X, Y, test_size=0.20, random_state=42, stratify=Y,
)


def create_preprocessor():
    return ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_features,
            ),
            (
                "numerical",
                StandardScaler(),
                numerical_features,
            )
        ]
    )


models = {
    "LogisticRegression": LogisticRegression(max_iter=1000, random_state=42),
    "RandomForestClassifier": RandomForestClassifier(n_estimators=100, random_state=42,n_jobs=-1),
}


results=[]
trained_models = {}

for name, classifier in models.items():
    print(f"\nTraining {name}...")

    pipeline = Pipeline(
        steps=[
            ("preprocessor", create_preprocessor()),
            ("classifier", classifier),
        ]
    )

    pipeline.fit(X_train, Y_train)

    predictions = pipeline.predict(X_test)
    probabilities = pipeline.predict_proba(X_test)[:, 1]

    accuracy = accuracy_score(Y_test, predictions)
    precision = precision_score(Y_test, predictions, zero_division=0)
    recall = recall_score(Y_test, predictions, zero_division=0)
    f1 = f1_score(Y_test, predictions, zero_division=0)
    roc_auc = roc_auc_score(Y_test, probabilities)

    print(f"Accuracy: {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall: {recall:.4f}")
    print(f"F1-Score: {f1:.4f}")
    print(f"ROC-AUC: {roc_auc:.4f}")

    results.append({
        "Model": name,
        "Accuracy": accuracy,
        "Precision": precision,
        "Recall": recall,
        "F1-Score": f1,
        "ROC-AUC": roc_auc,
    })

    trained_models[name] = pipeline


results_df = pd.DataFrame(results)

print("\n MODEL COMPARISON:")
print(results_df.to_string(index=False))


best_model_name = results_df.sort_values(
by="ROC-AUC", ascending=False).iloc[0]["Model"]
best_model = trained_models[best_model_name]

model_path = MODEL_DIR / "churn_model.joblib"
metrics_path = MODEL_DIR / "model_comparision.csv"

joblib.dump(best_model, model_path)
results_df.to_csv(metrics_path, index=False)

print(f"\n Selected Model: {best_model_name}")
print(f"Model saved to: {model_path}")
print(f"Metrics saved to: {metrics_path}")
print("\n Training completed successfully.")
