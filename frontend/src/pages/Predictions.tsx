
import { useState, type FormEvent } from "react";

import {
  predictChurn,
  type PredictionResult,
} from "../services/api";

export default function Predictions() {
  const [contract, setContract] = useState("Month-to-month");
  const [tenure, setTenure] = useState("");
  const [monthlyCharges, setMonthlyCharges] = useState("");
  const [internetService, setInternetService] = useState("Fiber optic");

  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePrediction(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const prediction = await predictChurn({
        contract,
        tenure: Number(tenure),
        monthly_charges: Number(monthlyCharges),
        internet_service: internetService,
      });

      setResult(prediction);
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

  const probability = result
    ? result.churn_probability * 100
    : 0;

  const riskLevel = result
    ? probability >= 70
      ? "High"
      : probability >= 40
      ? "Medium"
      : "Low"
    : "";

  const riskColor =
    riskLevel === "High"
      ? "#DC2626"
      : riskLevel === "Medium"
      ? "#CA8A04"
      : "#0D9488";

  const recommendation =
    riskLevel === "High"
      ? "Prioritize customer outreach and consider a retention offer."
      : riskLevel === "Medium"
      ? "Monitor engagement and provide proactive customer support."
      : "Maintain customer satisfaction with regular engagement.";

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-10">
        Churn Prediction
      </h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Customer Input */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-8">
            Customer Input
          </h2>

          <form onSubmit={handlePrediction} className="space-y-6">

            <div>
              <label htmlFor="contract" className="block mb-2 text-[#64748B]">
                Contract Type
              </label>
              <select
                id="contract"
                value={contract}
                onChange={(e) => setContract(e.target.value)}
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              >
                <option value="Month-to-month">Month-to-month</option>
                <option value="One year">One year</option>
                <option value="Two year">Two year</option>
              </select>
            </div>

            <div>
              <label htmlFor="tenure" className="block mb-2 text-[#64748B]">
                Tenure (Months)
              </label>
              <input
                id="tenure"
                type="number"
                min="0"
                max="120"
                required
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                placeholder="Enter tenure"
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="monthlyCharges" className="block mb-2 text-[#64748B]">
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

            <div>
              <label htmlFor="internetService" className="block mb-2 text-[#64748B]">
                Internet Service
              </label>
              <select
                id="internetService"
                value={internetService}
                onChange={(e) => setInternetService(e.target.value)}
                className="w-full p-3 border border-[#E2E8F0] rounded-lg"
              >
                <option value="Fiber optic">Fiber optic</option>
                <option value="DSL">DSL</option>
                <option value="No">No</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50"
            >
              {loading ? "Predicting..." : "Predict Churn"}
            </button>
          </form>
        </section>

        {/* Prediction Result */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-8">
            Prediction Result
          </h2>

          {error && (
            <p role="alert" className="text-[#DC2626]">
              {error}
            </p>
          )}

          {!result && !error && (
            <p className="text-[#64748B]">
              Enter customer details and click Predict Churn to see the result.
            </p>
          )}

          {result && (
            <div className="space-y-6">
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

              <div>
                <p className="text-[#64748B] mb-2">
                  Predicted Churn
                </p>
                <p className="font-semibold text-[#1E293B]">
                  {result.predicted_churn ? "Yes" : "No"}
                </p>
              </div>

              <div className="bg-[#F8FAFC] rounded-xl p-5">
                <p className="font-semibold text-[#1E293B] mb-2">
                  Recommended Action
                </p>
                <p className="text-[#64748B]">
                  {recommendation}
                </p>
              </div>

              <p className="text-sm text-[#64748B]">
                Model: {result.model_name}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
