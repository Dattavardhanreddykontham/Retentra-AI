from typing import Literal
from datetime import datetime
from pydantic import BaseModel,ConfigDict,Field

class CustomerCreate(BaseModel):
    customer_id: str = Field(min_length=1,max_length=50)
    contract: Literal["Month-to-month","One year","Two year"]
    tenure: int = Field(ge=0,le=120)
    monthly_charges: float = Field(ge=0)
    internet_service: Literal["Fiber optic", "DSL","No"]


class CustomerResponse(CustomerCreate):
    id:int

    model_config = ConfigDict(from_attributes=True)


class PredictionRequest(BaseModel):
    contract: Literal["Month-to-month","One year","Two year"]

    tenure: int = Field(ge=0,le=120)
    monthly_charges: float = Field(ge=0)
    internet_service: Literal["Fiber optic", "DSL","No"]

class PredictionResponse(BaseModel):
    churn_probability: float
    predicted_churn: bool
    model_name : str

class PredictionHistoryResponse(PredictionResponse):
    id: int
    contract: str
    tenure: int
    monthly_charges: float
    internet_service: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



class SimulationRequest(BaseModel):
    original: PredictionRequest
    scenario: PredictionRequest


class SimulationResponse(BaseModel):
    original_probability: float
    scenario_probability: float
    difference_percentage_points: float



class FeatureContribution(BaseModel):
    feature: str
    contribution: float


class ExplanationResponse(BaseModel):
    churn_probability: float
    baseline_log_odds: float
    contributions: list[FeatureContribution]
    model_name: str
