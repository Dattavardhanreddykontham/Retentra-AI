# Retentra AI

### Customer Churn Prediction & Retention Intelligence

Retentra AI is a full-stack machine learning web application that estimates the probability of customer churn and helps users explore potential retention strategies. It combines a React frontend, FastAPI backend, SQLite database, and a trained Logistic Regression model.

The application is an **academic decision-support prototype**, not a production-ready customer retention system.

## Key Features

- **Dashboard:** Customer statistics, prediction counts, risk distribution, and recent high-risk predictions.
- **Customer Management:** View, search, and create customer records.
- **Individual Churn Prediction:** Estimate churn probability, predicted churn outcome, and risk level from four customer attributes.
- **Explainable AI:** Display grouped Logistic Regression feature contributions for an individual prediction, showing which inputs increase or decrease the model's churn log-odds.
- **What-If Churn Simulator:** Compare the original customer attributes with hypothetical changes and display the predicted probability difference in **percentage points**.
- **CSV Batch Prediction:** Upload customer records in CSV format and generate predictions for up to 500 customers per batch.
- **Downloadable Retention Report:** Export batch results as a CSV containing customer attributes, churn probabilities, risk levels, predicted outcomes, and rule-based suggested retention actions.
- **Prediction History:** View previously saved predictions.
- **Interactive API Documentation:** Explore and test endpoints through FastAPI Swagger UI.

### What-If Simulator

The simulator sends an original customer profile and a modified scenario to `POST /predict/simulate`. Both are evaluated using the same trained model. The difference is reported as:

`(scenario churn probability - original churn probability) × 100`

A negative value indicates a lower *predicted* churn probability in the hypothetical scenario. Simulations do not create prediction-history entries. **These comparisons are model associations, not evidence that the change would cause a reduction in churn.**

### Explainable AI

`POST /predict/explain` transforms the customer's inputs with the deployed model's preprocessing pipeline and calculates grouped feature contributions from the Logistic Regression coefficients. The explanation covers:

- Contract Type
- Tenure (Months)
- Monthly Charges
- Internet Service

Contributions are measured in **log-odds**, not churn percentage points. Positive contributions increase the model's churn score; negative contributions decrease it. The contributions and model intercept describe the prediction calculation, not causal relationships. Requesting an explanation does not add another prediction-history entry.

### Retention Report

After running batch prediction on the **CSV Upload** page, select **Download Retention Report** to export a CSV with:

`CustomerID, Contract, Tenure, MonthlyCharges, InternetService, ChurnProbability, RiskLevel, PredictedChurn, RecommendedAction, Model`

Recommended actions are determined by application-defined risk rules. They are **not generated or validated by a separate recommendation model**. Batch predictions still follow the existing prediction-history behavior.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, Vite, Papa Parse |
| Backend | Python 3.12, FastAPI, Pydantic |
| Persistence | SQLite, SQLAlchemy |
| Machine Learning | pandas, NumPy, scikit-learn, joblib |
| Model evaluation | Logistic Regression, Random Forest |
| Testing and tools | pytest, Git, Figma, Visual Studio Code |

## Machine Learning

### Dataset

**IBM Telco Customer Churn dataset**

| Class | Records |
|---|---:|
| No churn | 5,174 |
| Churn | 1,869 |
| **Total** | **7,043** |

### Model Inputs

The deployed model uses four inputs:

| API field | Model dataset column | Description |
|---|---|---|
| `contract` | `Contract` | Month-to-month, One year, or Two year |
| `tenure` | `tenure` | Number of months as a customer |
| `monthly_charges` | `MonthlyCharges` | Monthly bill amount |
| `internet_service` | `InternetService` | Fiber optic, DSL, or No |

### Initial Model Comparison

| Metric | Logistic Regression | Random Forest |
|---|---:|---:|
| Accuracy | 77.50% | 75.66% |
| Precision | 59.41% | 54.92% |
| Recall | 48.13% | 46.26% |
| F1-score | 53.18% | 50.22% |
| ROC-AUC | 83.28% | 77.98% |

**Logistic Regression** was selected for deployment because it achieved the higher ROC-AUC in the initial evaluation. The deployed model is stored at `ml/saved_models/churn_model.joblib` and uses a preprocessing pipeline followed by the classifier.

The binary churn decision uses a **0.50 threshold**. The UI's separate risk categories are application-defined:

| Predicted churn probability | Risk level |
|---|---|
| Below 40% | Low |
| 40% to below 70% | Medium |
| 70% and above | High |

These risk cutoffs and retention suggestions are demonstration rules, not learned by the model.

### Limitations

- The model uses only four customer attributes and omits other potentially relevant factors.
- Initial churn-class recall was approximately **48%**, so some customers who actually churn may be missed.
- Risk probabilities are model estimates; calibration and deployment performance have not been established for a real business population.
- What-if comparisons and feature explanations **do not demonstrate causation**.
- Retention actions are rule-based suggestions, not empirically tested interventions.
- The project is designed for academic demonstration rather than real-world automated business decisions.

## Project Structure

```text
Retentra-AI/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── requirements.txt
│   └── tests/
│       └── test_api.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Customers.tsx
│   │   │   ├── Predictions.tsx
│   │   │   ├── Simulator.tsx
│   │   │   ├── CSVUpload.tsx
│   │   │   └── History.tsx
│   │   └── services/
│   │       └── api.ts
│   └── package.json
├── ml/
│   ├── explore_data.py
│   ├── train_model.py
│   └── saved_models/
│       ├── churn_model.joblib
│       └── model_comparision.csv
├── data/
│   ├── telco_churn.csv
│   └── sample_customers.csv
└── README.md
```

## Installation and Local Development

### Requirements

- Python **3.12**
- Node.js and npm
- Git

### 1. Clone the repository

```powershell
git clone https://github.com/Dattavardhanreddykontham/Retentra-AI.git
cd Retentra-AI
```

### 2. Start the backend

Open a PowerShell terminal in the project root:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

- Backend: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs

The backend loads the committed model artifact from `ml/saved_models/` and uses a local SQLite database.

### 3. Start the frontend

Open a **second PowerShell terminal** in the project root:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Frontend: http://localhost:5173

### 4. Run the checks

From `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest tests\test_api.py -v
```

Run backend tests from the **backend directory** so that imports such as `from database import ...` resolve correctly. Tests use an isolated SQLite test database.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Welcome message |
| GET | `/health` | Backend health check |
| GET | `/customers` | List customers |
| POST | `/customers` | Add a customer |
| POST | `/predict` | Predict one customer's churn and save history |
| POST | `/predict/batch` | Predict multiple customers |
| POST | `/predict/simulate` | Compare original and hypothetical scenarios without saving history |
| POST | `/predict/explain` | Return a customer's Logistic Regression feature contributions without saving history |
| GET | `/predictions/history` | Retrieve prediction history |
| GET | `/dashboard/stats` | Retrieve dashboard metrics |

### Example: What-If Simulation

`POST /predict/simulate`

```json
{
  "original": {
    "contract": "Month-to-month",
    "tenure": 4,
    "monthly_charges": 95,
    "internet_service": "Fiber optic"
  },
  "scenario": {
    "contract": "One year",
    "tenure": 4,
    "monthly_charges": 95,
    "internet_service": "Fiber optic"
  }
}
```

The response includes `original_probability`, `scenario_probability`, and `difference_percentage_points`.

### Example: Explainable AI

`POST /predict/explain`

```json
{
  "contract": "Month-to-month",
  "tenure": 4,
  "monthly_charges": 95,
  "internet_service": "Fiber optic"
}
```

The response includes the predicted churn probability, model intercept, and grouped feature contributions. The exact values depend on the saved model and the supplied inputs.

## Testing Status

The backend test suite contains **seven planned regression checks**: the five existing tests and two additional tests for the new machine-learning endpoints.

| Test | What it verifies | Verification status |
|---|---|---|
| `test_health` | API health endpoint | Passed |
| `test_get_customers` | Customer retrieval | Passed |
| `test_prediction` | Individual churn prediction | Passed |
| `test_invalid_prediction` | Invalid prediction input is rejected | Passed |
| `test_get_prediction_history` | Prediction-history retrieval | Passed |
| `test_simulator` | `POST /predict/simulate` returns both probabilities and their difference | Add and run |
| `test_explainable_ai` | `POST /predict/explain` returns probability and four grouped feature contributions | Add and run |

**Last confirmed pytest result: 5 passed, 1 deprecation warning.** The two additional tests have been provided for inclusion in `backend/tests/test_api.py`, but a passing run of all seven has **not yet been confirmed**. After adding them, run:

```powershell
cd C:\Users\datta\Retentra-AI\backend
.\.venv\Scripts\python.exe -m pytest tests\test_api.py -v
```

The expected result, once both additions pass, is `7 passed`. Update the verification status in this section after that run. The What-If Simulator, Explainable AI, and CSV report have also been exercised manually in the UI. Frontend lint and production build were reported successful.

## Live Demo Walkthrough

1. **Dashboard:** Review the overview and customer risk distribution.
2. **Customers:** Browse and search customer records.
3. **Predictions:** Generate a churn score and select **Explain This Prediction**.
4. **Simulator:** Modify contract or other customer attributes and compare the resulting predicted probabilities.
5. **CSV Upload:** Import `data/sample_customers.csv`, run batch prediction, and download the retention report.
6. **History:** Review saved predictions, noting that simulations and explanations do not create new history entries.

## Possible Future Improvements

- Improve recall and evaluate probability calibration.
- Expand the input feature set and evaluate additional models.
- Associate prediction-history entries with customer IDs.
- Validate and potentially refine risk thresholds and retention actions.
- Extend automated coverage for CSV report downloads, frontend interactions, and prediction-history invariants.
- Add model monitoring, drift detection, and a retraining workflow.

## Project Status

**Full-stack academic prototype implemented and locally demonstrated.** The application includes the original churn prediction workflow plus What-If Simulation, Explainable AI, and downloadable CSV retention reports. Deployment to a production environment and real-world business validation are outside the project's current scope.

## Repository

https://github.com/Dattavardhanreddykontham/Retentra-AI
