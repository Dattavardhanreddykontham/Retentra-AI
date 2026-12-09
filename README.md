
# Retentra AI
### Customer Churn Prediction & Retention Intelligence

Retentra AI is a full-stack machine learning web application
designed to predict customer churn and help businesses identify
customers who may be at risk of leaving.

The application combines a React frontend, FastAPI backend,
SQLite database, and a trained machine learning model.

## Features

- Interactive dashboard with customer and prediction statistics
- Customer management with search and record creation
- Machine learning-based customer churn prediction
- Churn probability and risk classification
- Suggested customer retention actions
- CSV batch prediction for multiple customers
- Persistent prediction history
- REST API with interactive Swagger documentation

## Technology Stack

### Frontend
- React
- TypeScript
- Tailwind CSS
- Vite

### Backend
- Python 3.12
- FastAPI
- SQLAlchemy
- SQLite
- Pydantic

### Machine Learning
- pandas
- NumPy
- scikit-learn
- Logistic Regression
- Random Forest
- joblib

### Testing and Development
- pytest
- Git
- Figma
- Visual Studio Code

## Machine Learning

### Dataset

IBM Telco Customer Churn Dataset

- Total records: 7,043
- Non-churned customers: 5,174
- Churned customers: 1,869

### Input Features

The initial prediction model uses four features:

1. Contract Type
2. Tenure (Months)
3. Monthly Charges
4. Internet Service

### Model Comparison

| Metric | Logistic Regression | Random Forest |
|--------|---------------------|---------------|
| Accuracy | 77.50% | 75.66% |
| Precision | 59.41% | 54.92% |
| Recall | 48.13% | 46.26% |
| F1-score | 53.18% | 50.22% |
| ROC-AUC | 83.28% | 77.98% |

Logistic Regression was selected for deployment because it
achieved the higher ROC-AUC in the initial evaluation.

The model uses a 0.5 binary classification threshold.

Risk categories are assigned using application rules:

- Low Risk: below 40%
- Medium Risk: 40% to below 70%
- High Risk: 70% and above

These risk thresholds and retention recommendations are
application-defined, not learned directly by the ML model.

### Model Limitations

The model currently uses four customer features, and its
churn-class recall is approximately 48% at the default
classification threshold.

This is a demonstration model and is not intended to make
automated business decisions without further validation.

## Project Structure

Retentra-AI/
  backend/
    main.py
    database.py
    models.py
    schemas.py
    requirements.txt
    tests/
      test_api.py

  frontend/
    src/
      components/
      pages/
      services/
        api.ts

  ml/
    explore_data.py
    train_model.py
    saved_models/
      churn_model.joblib
      model_comparison.csv

  data/
    telco_churn.csv
    sample_customers.csv

  README.md

## Installation

### Prerequisites

- Python 3.12
- Node.js and npm
- Git

### 1. Clone the repository

Clone this repository using its GitHub URL and open the
Retentra-AI folder.

### 2. Backend Setup

From the project root:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

The FastAPI backend runs at:

http://127.0.0.1:8000

Swagger API documentation:

http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal from the project root:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open:

http://localhost:5173

### 4. Run Automated Tests

From the backend directory:

```powershell
.\.venv\Scripts\python.exe -m pytest tests/test_api.py -v
```

The automated tests use an isolated SQLite test database.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /health | Backend health check |
| GET | /customers | Retrieve customers |
| POST | /customers | Create a customer |
| POST | /predict | Individual churn prediction |
| POST | /predict/batch | Batch churn prediction |
| GET | /predictions/history | Retrieve prediction history |
| GET | /dashboard/stats | Retrieve dashboard statistics |

## Testing

Automated API tests cover:

- Health checks
- Customer retrieval
- Valid ML predictions
- Invalid prediction requests
- Prediction history retrieval

Additional manual testing verified customer creation,
duplicate prevention, batch prediction, and dashboard updates.

## Future Improvements

- Improve churn recall and probability calibration
- Introduce additional customer features
- Associate saved predictions with customer IDs
- Evaluate and refine risk thresholds
- Add model monitoring and retraining
- Expand automated test coverage

## Project Status

The core full-stack MVP has been implemented and tested
locally. Final repository documentation and publishing
are in progress.
