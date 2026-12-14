
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app

# Use a separate in-memory SQLite database.
test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    autocommit=False,
)


@pytest.fixture
def client():
    # Start each test with a fresh database.
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=test_engine)


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_get_customers(client):
    response = client.get("/customers")

    assert response.status_code == 200
    assert response.json() == []


def test_prediction(client):
    customer = {
        "contract": "Month-to-month",
        "tenure": 4,
        "monthly_charges": 95,
        "internet_service": "Fiber optic",
    }

    response = client.post("/predict", json=customer)

    assert response.status_code == 200

    data = response.json()

    assert 0 <= data["churn_probability"] <= 1
    assert isinstance(data["predicted_churn"], bool)
    assert data["model_name"] == "Logistic Regression"

    # Verify the prediction was saved in the test database.
    history = client.get("/predictions/history")

    assert history.status_code == 200
    assert len(history.json()) == 1


def test_invalid_prediction(client):
    customer = {
        "contract": "Invalid contract",
        "tenure": -5,
        "monthly_charges": 95,
        "internet_service": "Fiber optic",
    }

    response = client.post("/predict", json=customer)

    assert response.status_code == 422


def test_get_prediction_history(client):
    response = client.get("/predictions/history")

    assert response.status_code == 200
    assert response.json() == []



def test_simulator(client):
    customer = {
        "contract": "Month-to-month",
        "tenure": 4,
        "monthly_charges": 95,
        "internet_service": "Fiber optic",
    }

    response = client.post(
        "/predict/simulate",
        json={
            "original": customer,
            "scenario": {
                **customer,
                "contract": "One year",
            },
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert 0 <= data["original_probability"] <= 1
    assert 0 <= data["scenario_probability"] <= 1
    assert "difference_percentage_points" in data


def test_explainable_ai(client):
    customer = {
        "contract": "Month-to-month",
        "tenure": 4,
        "monthly_charges": 95,
        "internet_service": "Fiber optic",
    }

    response = client.post(
        "/predict/explain",
        json=customer,
    )

    assert response.status_code == 200

    data = response.json()

    assert 0 <= data["churn_probability"] <= 1
    assert len(data["contributions"]) == 4
    assert data["model_name"] == "Logistic Regression"
