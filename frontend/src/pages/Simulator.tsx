
import { useState, type FormEvent } from "react";

import {
  simulateChurn,
  type PredictionInput,
  type SimulationResult,
} from "../services/api";

const initialCustomer: PredictionInput = {
  contract: "Month-to-month",
  tenure: 4,
  monthly_charges: 95,
  internet_service: "Fiber optic",
};

  function CustomerFields({
    title,
    data,
    onChange,
  }: {
    title: string;
    data: PredictionInput;
    onChange: (value: PredictionInput) => void;
  }) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h2 className="text-xl font-semibold text-[#1E293B] mb-6">
          {title}
        </h2>

        <div className="space-y-5">
          <div>
            <label className="block mb-2 text-[#64748B]">
              Contract Type
            </label>

            <select
              value={data.contract}
              onChange={(e) =>
                onChange({ ...data, contract: e.target.value })
              }
              className="w-full p-3 border border-[#E2E8F0] rounded-lg"
            >
              <option value="Month-to-month">Month-to-month</option>
              <option value="One year">One year</option>
              <option value="Two year">Two year</option>
            </select>
          </div>

          <div>
            <label className="block mb-2 text-[#64748B]">
              Tenure (Months)
            </label>

            <input
              type="number"
              min="0"
              max="120"
              step="1"
              required
              value={data.tenure}
              onChange={(e) =>
                onChange({
                  ...data,
                  tenure: Number(e.target.value),
                })
              }
              className="w-full p-3 border border-[#E2E8F0] rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-2 text-[#64748B]">
              Monthly Charges ($)
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={data.monthly_charges}
              onChange={(e) =>
                onChange({
                  ...data,
                  monthly_charges: Number(e.target.value),
                })
              }
              className="w-full p-3 border border-[#E2E8F0] rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-2 text-[#64748B]">
              Internet Service
            </label>

            <select
              value={data.internet_service}
              onChange={(e) =>
                onChange({
                  ...data,
                  internet_service: e.target.value,
                })
              }
              className="w-full p-3 border border-[#E2E8F0] rounded-lg"
            >
              <option value="Fiber optic">Fiber optic</option>
              <option value="DSL">DSL</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>
      </div>
    );
  }


export default function Simulator() {
  const [original, setOriginal] = useState<PredictionInput>({
    ...initialCustomer,
  });

  const [scenario, setScenario] = useState<PredictionInput>({
    ...initialCustomer,
    contract: "One year",
  });

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSimulate(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await simulateChurn({
        original,
        scenario,
      });

      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to run the simulation."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-3">
        What-If Churn Simulator
      </h1>

      <p className="text-[#64748B] mb-8">
        Compare customer scenarios using the trained churn prediction model.
      </p>

      <form onSubmit={handleSimulate}>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <CustomerFields
            title="Original Customer"
            data={original}
            onChange={setOriginal}
          />

          <CustomerFields
            title="Modified Scenario"
            data={scenario}
            onChange={setScenario}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50"
        >
          {loading ? "Simulating..." : "Compare Churn Risk"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-6 text-[#DC2626]">
          {error}
        </p>
      )}

      {result && (
        <section className="mt-8 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-6">
            Simulation Results
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-[#F8FAFC] rounded-lg p-6">
              <p className="text-[#64748B] mb-2">Original Risk</p>
              <h3 className="text-3xl font-bold text-[#1E293B]">
                {(result.original_probability * 100).toFixed(2)}%
              </h3>
            </div>

            <div className="bg-[#F8FAFC] rounded-lg p-6">
              <p className="text-[#64748B] mb-2">Scenario Risk</p>
              <h3 className="text-3xl font-bold text-[#1E293B]">
                {(result.scenario_probability * 100).toFixed(2)}%
              </h3>
            </div>

            <div className="bg-[#F8FAFC] rounded-lg p-6">
              <p className="text-[#64748B] mb-2">Risk Difference</p>
              <h3
                className="text-3xl font-bold"
                style={{
                  color:
                    result.difference_percentage_points > 0
                      ? "#DC2626"
                      : "#0D9488",
                }}
              >
                {result.difference_percentage_points > 0 ? "+" : ""}
                {result.difference_percentage_points.toFixed(2)} pp
              </h3>
            </div>
          </div>

          <p className="text-sm text-[#64748B] mt-6">
            A negative difference indicates lower predicted churn risk in
            the modified scenario. These comparisons do not establish
            that changing a customer attribute will cause churn to change.
          </p>
        </section>
      )}
    </main>
  );
}
