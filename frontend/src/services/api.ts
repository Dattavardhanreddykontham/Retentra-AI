const API_BASE_URL = "http://127.0.0.1:8000";

export type Customer ={
    id: number;
    customer_id: string;
    contract: string;
    tenure: number;
    monthly_charges: number;
    internet_service: string;
};

export async function getCustomers(): Promise<Customer[]>{
    const response = await fetch(`${API_BASE_URL}/customers`);

    if (!response.ok){
        throw new Error(
            `Failed to fetch customers: ${response.status}`
        );
    }

    return response.json();
}

export type CustomerInput = Omit<Customer, "id">;

export async function createCustomer(
    customer: CustomerInput
): Promise<Customer>{
    const response = await fetch(`${API_BASE_URL}/customers`,{
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(customer),
    });

    if (!response.ok) {
        if(response.status === 409) {
            throw new Error("Customer ID already exists.");
        }

        throw new Error(`Failed to create customer: ${response.status}`);
    }

    return response.json();
}


export type PredictionInput = {
  contract: string;
  tenure: number;
  monthly_charges: number;
  internet_service: string;
};

export type PredictionResult = {
  churn_probability: number;
  predicted_churn: boolean;
  model_name: string;
};

export async function predictChurn(
  customer: PredictionInput
): Promise<PredictionResult> {
  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(customer),
  });

  if (!response.ok) {
    throw new Error(
      `Prediction failed (HTTP ${response.status})`
    );
  }

  return response.json();
}


export type PredictionHistoryRecord = {
  id: number;
  contract: string;
  tenure: number;
  monthly_charges: number;
  internet_service: string;
  churn_probability: number;
  predicted_churn: boolean;
  model_name: string;
  created_at: string;
};

export async function getPredictionHistory(): Promise<
  PredictionHistoryRecord[]
> {
  const response = await fetch(
    `${API_BASE_URL}/predictions/history`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to load prediction history: ${response.status}`
    );
  }

  return response.json();
}



export type BatchPrediction = {
  row: number;
  churn_probability: number;
  predicted_churn: boolean;
  model_name: string;
};

export type BatchPredictionResponse = {
  total_customers: number;
  predictions: BatchPrediction[];
};

export async function predictBatch(
  customers: PredictionInput[]
): Promise<BatchPredictionResponse> {
  const response = await fetch(`${API_BASE_URL}/predict/batch`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(customers),
  });

  if (!response.ok) {
    const details = await response.json().catch(() => null);

    throw new Error(
      typeof details?.detail === "string"
        ? details.detail
        : `Batch prediction failed (HTTP ${response.status})`
    );
  }

  return response.json();
}



export type DashboardStats = {
  total_customers: number;
  total_predictions: number;
  high_risk_predictions: number;
  average_churn_probability: number;

  risk_distribution: {
    low: number;
    medium: number;
    high: number;
  };

  recent_high_risk: {
    prediction_id: number;
    contract: string;
    churn_probability: number;
    created_at: string;
  }[];
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const response = await fetch(`${API_BASE_URL}/dashboard/stats`);

  if (!response.ok) {
    throw new Error(
      `Failed to load dashboard statistics: ${response.status}`
    );
  }

  return response.json();
}


export type SimulationInput = {
  original: PredictionInput;
  scenario: PredictionInput;
};

export type SimulationResult = {
  original_probability: number;
  scenario_probability: number;
  difference_percentage_points: number;
};

export async function simulateChurn(
  data: SimulationInput
): Promise<SimulationResult> {
  const response = await fetch(
    `${API_BASE_URL}/predict/simulate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Simulation failed (HTTP ${response.status})`
    );
  }

  return response.json();
}


export type FeatureContribution = {
  feature: string;
  contribution: number;
};

export type ExplanationResult = {
  churn_probability: number;
  baseline_log_odds: number;
  contributions: FeatureContribution[];
  model_name: string;
};

export async function explainChurn(
  customer: PredictionInput
): Promise<ExplanationResult> {
  const response = await fetch(
    `${API_BASE_URL}/predict/explain`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(customer),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Explanation failed (HTTP ${response.status})`
    );
  }

  return response.json();
}
