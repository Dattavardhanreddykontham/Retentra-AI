
import { useState, type FormEvent } from "react";

import {
  predictChurn,
  explainChurn,
  type PredictionInput,
  type PredictionResult,
  type ExplanationResult,
} from "../services/api";

export default function Predictions() {
  // Customer input state
  const [contract, setContract] = useState("Month-to-month");
  const [tenure, setTenure] = useState("");
  const [monthlyCharges, setMonthlyCharges] = useState("");
  const [internetService, setInternetService] = useState("Fiber optic");

  // Prediction state
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Explainable AI state
  const [explanation, setExplanation] =
    useState<ExplanationResult | null>(null);

  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState("");

  const [lastPredictedInput, setLastPredictedInput] =
    useState<PredictionInput | null>(null);

  // Generate a churn prediction
  async function handlePrediction(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);
    setExplanation(null);
    setExplanationError("");
    setLastPredictedInput(null);

    const customerInput: PredictionInput = {
      contract,
      tenure: Number(tenure),
      monthly_charges: Number(monthlyCharges),
      internet_service: internetService,
    };

    try {
      const prediction = await predictChurn(customerInput);

      setResult(prediction);
      setLastPredictedInput(customerInput);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate prediction."
      );
    } finally {
      setLoading(false);
    }
  }

  // Explain the most recently generated prediction
  async function handleExplain() {
    if (!lastPredictedInput) return;

    setExplanationLoading(true);
    setExplanationError("");
    setExplanation(null);

    try {
      const explanationData = await explainChurn(
        lastPredictedInput
      );

      setExplanation(explanationData);
    } catch (err) {
      setExplanationError(
        err instanceof Error
          ? err.message
          : "Unable to explain the prediction."
      );
    } finally {
      setExplanationLoading(false);
    }
  }

  // Calculate risk percentage
  const probability = result
    ? result.churn_probability * 100
    : 0;

  // Assign risk category
  const riskLevel = result
    ? probability >= 70
      ? "High"
      : probability >= 40
        ? "Medium"
        : "Low"
    : "";

  // Risk colors
  const riskColor =
    riskLevel === "High"
      ? "#DC2626"
      : riskLevel === "Medium"
        ? "#CA8A04"
        : "#0D9488";

  // Retention recommendations
  const recommendation =
    riskLevel === "High"
      ? "Prioritize customer outreach and consider a retention offer."
      : riskLevel === "Medium"
        ? "Monitor engagement and provide proactive customer support."
        : "Maintain customer satisfaction with regular engagement.";

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">

      {/* Page Heading */}
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-10">
        Churn Prediction
      </h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* LEFT PANEL — CUSTOMER INPUT */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">

          <h2 className="text-xl font-semibold text-[#1E293B] mb-8">
            Customer Input
          </h2>

          <form onSubmit={handlePrediction} className="space-y-6">

            {/* Contract Type */}
            <div>
              <label
                htmlFor="contract"
                className="block mb-2 text-[#64748B]"
              >
                Contract Type
              </label>

              <select
                id="contract"
                value={contract}
                onChange={(e) => setContract(e.target.value)}
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              >
                <option value="Month-to-month">
                  Month-to-month
                </option>
                <option value="One year">
                  One year
                </option>
                <option value="Two year">
                  Two year
                </option>
              </select>
            </div>

            {/* Tenure */}
            <div>
              <label
                htmlFor="tenure"
                className="block mb-2 text-[#64748B]"
              >
                Tenure (Months)
              </label>

              <input
                id="tenure"
                type="number"
                min="0"
                max="120"
                step="1"
                required
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                placeholder="Enter tenure"
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              />
            </div>

            {/* Monthly Charges */}
            <div>
              <label
                htmlFor="monthlyCharges"
                className="block mb-2 text-[#64748B]"
              >
                Monthly Charges ($)
              </label>

              <input
                id="monthlyCharges"
                type="number"
                min="0"
                step="0.01"
                required
                value={monthlyCharges}
                onChange={(e) => setMonthlyCharges(e.target.value)}
                placeholder="Enter monthly charges"
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              />
            </div>

            {/* Internet Service */}
            <div>
              <label
                htmlFor="internetService"
                className="block mb-2 text-[#64748B]"
              >
                Internet Service
              </label>

              <select
                id="internetService"
                value={internetService}
                onChange={(e) => setInternetService(e.target.value)}
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              >
                <option value="Fiber optic">
                  Fiber optic
                </option>
                <option value="DSL">
                  DSL
                </option>
                <option value="No">
                  No
                </option>
              </select>
            </div>

            {/* Predict Button */}
            <button
              type="submit"
              disabled={loading}
              className="bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50"
            >
              {loading ? "Predicting..." : "Predict Churn"}
            </button>

          </form>
        </section>

        {/* RIGHT PANEL — PREDICTION RESULT */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">

          <h2 className="text-xl font-semibold text-[#1E293B] mb-8">
            Prediction Result
          </h2>

          {/* Prediction Error */}
          {error && (
            <p role="alert" className="text-[#DC2626]">
              {error}
            </p>
          )}

          {/* Initial State */}
          {!result && !error && (
            <p className="text-[#64748B]">
              Enter customer details and click Predict Churn
              to see the result.
            </p>
          )}

          {/* Prediction Result */}
          {result && (
            <div className="space-y-6">

              {/* Churn Probability */}
              <div className="bg-[#F8FAFC] rounded-xl p-6">
                <p className="text-[#64748B] mb-2">
                  Churn Probability
                </p>

                <h3
                  className="text-4xl font-bold"
                  style={{ color: riskColor }}
                >
                  {probability.toFixed(2)}%
                </h3>
              </div>

              {/* Risk Level */}
              <div>
                <p className="text-[#64748B] mb-2">
                  Risk Level
                </p>

                <p
                  className="text-xl font-semibold"
                  style={{ color: riskColor }}
                >
                  {riskLevel} Risk
                </p>
              </div>

              {/* Predicted Churn */}
              <div>
                <p className="text-[#64748B] mb-2">
                  Predicted Churn
                </p>

                <p className="font-semibold text-[#1E293B]">
                  {result.predicted_churn ? "Yes" : "No"}
                </p>
              </div>

              {/* Recommended Action */}
              <div className="bg-[#F8FAFC] rounded-xl p-5">
                <p className="font-semibold text-[#1E293B] mb-2">
                  Recommended Action
                </p>

                <p className="text-[#64748B]">
                  {recommendation}
                </p>
              </div>

              {/* Model Name */}
              <p className="text-sm text-[#64748B]">
                Model: {result.model_name}
              </p>

              {/* EXPLAINABLE AI SECTION */}
              <div className="border-t border-[#E2E8F0] pt-6 mt-6">

                <h3 className="text-xl font-semibold text-[#1E293B] mb-3">
                  Explainable AI
                </h3>

                <p className="text-sm text-[#64748B] mb-5">
                  Understand how customer attributes contribute
                  to the model's churn prediction.
                </p>

                {/* Explain Button */}
                <button
                  type="button"
                  onClick={handleExplain}
                  disabled={explanationLoading}
                  className="bg-[#0D9488] text-white px-5 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50"
                >
                  {explanationLoading
                    ? "Analyzing..."
                    : "Explain This Prediction"}
                </button>

                {/* Explanation Error */}
                {explanationError && (
                  <p role="alert" className="text-[#DC2626] mt-4">
                    {explanationError}
                  </p>
                )}

                {/* Explanation Results */}
                {explanation && (
                  <div className="mt-6 space-y-5">

                    <p className="text-sm text-[#64748B]">
                      Feature Contributions (Log-Odds)
                    </p>

                    {explanation.contributions.map((item) => {
                      const positive = item.contribution > 0;

                      const barWidth = Math.min(
                        Math.abs(item.contribution) * 40,
                        100
                      );

                      return (
                        <div key={item.feature}>

                          <div className="flex justify-between items-center mb-2">

                            <span className="text-sm font-medium text-[#1E293B]">
                              {item.feature}
                            </span>

                            <span
                              className="text-sm font-semibold"
                              style={{
                                color: positive
                                  ? "#DC2626"
                                  : "#0D9488",
                              }}
                            >
                              {positive ? "+" : ""}
                              {item.contribution.toFixed(4)}
                            </span>

                          </div>

                          {/* Contribution Bar */}
                          <div className="w-full h-3 bg-[#E2E8F0] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${barWidth}%`,
                                backgroundColor: positive
                                  ? "#DC2626"
                                  : "#0D9488",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}

                    {/* Explanation Notes */}
                    <p className="text-xs text-[#64748B]">
                      Red indicates a positive contribution to
                      churn log-odds. Teal indicates a negative
                      contribution.
                    </p>

                    <p className="text-xs text-[#64748B]">
                      Contributions are measured in log-odds,
                      not percentages or percentage points.
                      They describe the model's calculation,
                      not causal relationships.
                    </p>

                    <p className="text-xs text-[#64748B]">
                      Model Intercept:{" "}
                      {explanation.baseline_log_odds.toFixed(4)}
                    </p>

                  </div>
                )}

              </div>
              {/* END EXPLAINABLE AI */}

            </div>
          )}

        </section>
      </div>
    </main>
  );
}
