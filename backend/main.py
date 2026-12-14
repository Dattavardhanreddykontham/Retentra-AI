from pathlib import Path

import joblib
import pandas as pd

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import select,func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Customer, PredictionHistory

from schemas import (
    CustomerCreate,
    CustomerResponse,
    PredictionRequest,
    PredictionResponse,
    PredictionHistoryResponse,
    SimulationRequest,
    SimulationResponse,
    ExplanationResponse,
    FeatureContribution,
)
app = FastAPI(
    title ="Retentra AI API",
    description="Customer Churn Prediction Backend",
    version="1.0.0"
)


# Locate the saved machine learning model
BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR.parent
    / "ml"
    / "saved_models"
    / "churn_model.joblib"
)

# Load the trained model
churn_model = joblib.load(MODEL_PATH)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials= False,
    allow_methods=["GET","POST"],
    allow_headers=["content-Type"],
)

Base.metadata.create_all(bind=engine)

@app.get("/")
def home():
    return{"message": "Welcome to Retentra AI Backend"}

@app.get("/health")
def health_check():
    return{
        "status":"healthy",
        "service":"Retentra AI API",
    }

@app.post(
    "/customers",
    response_model=CustomerResponse,
    status_code = status.HTTP_201_CREATED,
)

def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db),

):
    new_customer = Customer(**customer.model_dump())

    db.add(new_customer)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Customer ID already exists",
        )
    db.refresh(new_customer)
    return new_customer

@app.get("/customers", response_model=list[CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    customers = db.scalars(
        select(Customer).order_by(Customer.id)
    ).all()

    return customers



@app.post(
    "/predict",
    response_model=PredictionResponse,
)
def predict_churn(
    customer: PredictionRequest,
    db: Session = Depends(get_db),
):
    input_data = pd.DataFrame([
        {
            "Contract": customer.contract,
            "tenure": customer.tenure,
            "MonthlyCharges": customer.monthly_charges,
            "InternetService": customer.internet_service,
        }
    ])

    probability = float(
        churn_model.predict_proba(input_data)[0][1]
    )

    predicted_churn = probability >= 0.5

    # Save the prediction to SQLite.
    record = PredictionHistory(
        contract=customer.contract,
        tenure=customer.tenure,
        monthly_charges=customer.monthly_charges,
        internet_service=customer.internet_service,
        churn_probability=probability,
        predicted_churn=bool(predicted_churn),
    )

    db.add(record)
    db.commit()

    return {
        "churn_probability": round(probability, 4),
        "predicted_churn": bool(predicted_churn),
        "model_name": "Logistic Regression",
    }




@app.get(
    "/predictions/history",
    response_model=list[PredictionHistoryResponse],
)
def get_prediction_history(
    db: Session = Depends(get_db),
):
    records = db.scalars(
        select(PredictionHistory)
        .order_by(PredictionHistory.id.desc())
    ).all()

    return [
        {
            "id": record.id,
            "contract": record.contract,
            "tenure": record.tenure,
            "monthly_charges": record.monthly_charges,
            "internet_service": record.internet_service,
            "churn_probability": record.churn_probability,
            "predicted_churn": record.predicted_churn,
            "model_name": "Logistic Regression",
            "created_at": record.created_at,
        }
        for record in records
    ]

@app.post("/predict/batch")
def predict_batch(
    customers: list[PredictionRequest],
    db: Session = Depends(get_db),
):
    if len(customers) == 0:
        raise HTTPException(
            status_code=400,
            detail="At least one customer is required."
        )

    if len(customers) > 500:
        raise HTTPException(
            status_code=400,
            detail="Maximum 500 customers per batch."
        )

    # Convert customer records into model input.
    input_data = pd.DataFrame([
        {
            "Contract": customer.contract,
            "tenure": customer.tenure,
            "MonthlyCharges": customer.monthly_charges,
            "InternetService": customer.internet_service,
        }
        for customer in customers
    ])

    # Generate predictions for all customers.
    probabilities = churn_model.predict_proba(
        input_data
    )[:, 1]

    results = []

    for index, (customer, probability) in enumerate(
        zip(customers, probabilities), start=1
    ):
        probability = float(probability)
        predicted_churn = probability >= 0.5

        # Save each prediction to SQLite.
        record = PredictionHistory(
            contract=customer.contract,
            tenure=customer.tenure,
            monthly_charges=customer.monthly_charges,
            internet_service=customer.internet_service,
            churn_probability=probability,
            predicted_churn=bool(predicted_churn),
        )

        db.add(record)

        results.append({
            "row": index,
            "churn_probability": round(probability, 4),
            "predicted_churn": bool(predicted_churn),
            "model_name": "Logistic Regression",
        })

    # Save the entire batch.
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "total_customers": len(customers),
        "predictions": results,
    }

@app.get("/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
):
    # Number of customers stored in SQLite
    total_customers = db.scalar(
        select(func.count(Customer.id))
    ) or 0

    # Retrieve saved ML predictions
    predictions = db.scalars(
        select(PredictionHistory)
        .order_by(PredictionHistory.id.desc())
    ).all()

    total_predictions = len(predictions)

    # Risk thresholds match our React prediction UI
    high_risk = [
        record for record in predictions
        if record.churn_probability >= 0.70
    ]

    medium_risk = [
        record for record in predictions
        if 0.40 <= record.churn_probability < 0.70
    ]

    low_risk = [
        record for record in predictions
        if record.churn_probability < 0.40
    ]

    # Average probability across saved predictions
    avg_risk = (
        sum(
            record.churn_probability
            for record in predictions
        ) / total_predictions
        if total_predictions > 0
        else 0
    )

    # Five most recent high-risk predictions
    recent_high_risk = [
        {
            "prediction_id": record.id,
            "contract": record.contract,
            "churn_probability": round(
                record.churn_probability, 4
            ),
            "created_at": record.created_at,
        }
        for record in high_risk[:5]
    ]

    return {
        "total_customers": total_customers,
        "total_predictions": total_predictions,
        "high_risk_predictions": len(high_risk),
        "average_churn_probability": round(avg_risk, 4),
        "risk_distribution": {
            "low": len(low_risk),
            "medium": len(medium_risk),
            "high": len(high_risk),
        },
        "recent_high_risk": recent_high_risk,
    }

@app.post(
    "/predict/simulate",
    response_model=SimulationResponse,
)
def simulate_churn(request: SimulationRequest):

    # Original customer information
    original_data = {
        "Contract": request.original.contract,
        "tenure": request.original.tenure,
        "MonthlyCharges": request.original.monthly_charges,
        "InternetService": request.original.internet_service,
    }

    # Hypothetical customer information
    scenario_data = {
        "Contract": request.scenario.contract,
        "tenure": request.scenario.tenure,
        "MonthlyCharges": request.scenario.monthly_charges,
        "InternetService": request.scenario.internet_service,
    }

    # Predict both scenarios using the existing model
    input_data = pd.DataFrame([
        original_data,
        scenario_data,
    ])

    probabilities = churn_model.predict_proba(
        input_data
    )[:, 1]

    original_probability = float(probabilities[0])
    scenario_probability = float(probabilities[1])

    # Difference measured in percentage points
    difference = (
        scenario_probability - original_probability
    ) * 100

    return {
        "original_probability": round(
            original_probability, 4
        ),
        "scenario_probability": round(
            scenario_probability, 4
        ),
        "difference_percentage_points": round(
            difference, 2
        ),
    }


@app.post(
    "/predict/explain",
    response_model=ExplanationResponse,
)
def explain_prediction(customer: PredictionRequest):

    # Prepare the same four features used during training.
    input_data = pd.DataFrame([
        {
            "Contract": customer.contract,
            "tenure": customer.tenure,
            "MonthlyCharges": customer.monthly_charges,
            "InternetService": customer.internet_service,
        }
    ])

    # Access the preprocessing and classifier steps.
    preprocessor = churn_model.named_steps["preprocessor"]
    classifier = churn_model.named_steps["classifier"]

    # This explanation method requires Logistic Regression.
    if not hasattr(classifier, "coef_"):
        raise HTTPException(
            status_code=500,
            detail="Model does not support coefficient explanations.",
        )

    # Transform the customer exactly as during training.
    transformed = preprocessor.transform(input_data)

    if hasattr(transformed, "toarray"):
        transformed = transformed.toarray()

    values = transformed[0]
    coefficients = classifier.coef_[0]
    feature_names = preprocessor.get_feature_names_out()

    # Contribution of each encoded model feature.
    encoded_contributions = values * coefficients

    grouped = {
        "Contract Type": 0.0,
        "Tenure": 0.0,
        "Monthly Charges": 0.0,
        "Internet Service": 0.0,
    }

    # Combine one-hot encoded categories into readable groups.
    for name, contribution in zip(
        feature_names, encoded_contributions
    ):
        name = str(name)
        contribution = float(contribution)

        if name.startswith("categorical__Contract_"):
            grouped["Contract Type"] += contribution

        elif name.startswith("categorical__InternetService_"):
            grouped["Internet Service"] += contribution

        elif name == "numerical__tenure":
            grouped["Tenure"] += contribution

        elif name == "numerical__MonthlyCharges":
            grouped["Monthly Charges"] += contribution

        else:
            raise ValueError(
                f"Unexpected model feature: {name}"
            )

    probability = float(
        churn_model.predict_proba(input_data)[0][1]
    )

    contributions = [
        {
            "feature": feature,
            "contribution": round(value, 4),
        }
        for feature, value in grouped.items()
    ]

    return {
        "churn_probability": round(probability, 4),
        "baseline_log_odds": round(
            float(classifier.intercept_[0]), 4
        ),
        "contributions": contributions,
        "model_name": "Logistic Regression",
    }

