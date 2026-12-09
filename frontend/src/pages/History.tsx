
import { useEffect, useState } from "react";

import {
  getPredictionHistory,
  type PredictionHistoryRecord,
} from "../services/api";

export default function History() {
  const [history, setHistory] = useState<PredictionHistoryRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await getPredictionHistory();
        setHistory(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load prediction history."
        );
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  function getRiskLevel(probability: number) {
    const percentage = probability * 100;

    if (percentage >= 70) return "High";
    if (percentage >= 40) return "Medium";
    return "Low";
  }

  const riskColors = {
    High: "#DC2626",
    Medium: "#CA8A04",
    Low: "#0D9488",
  };

  const filteredHistory = history.filter((record) => {
    const query = search.toLowerCase();

    return (
      record.contract.toLowerCase().includes(query) ||
      record.model_name.toLowerCase().includes(query) ||
      `PRED-${String(record.id).padStart(3, "0")}`
        .toLowerCase()
        .includes(query)
    );
  });

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-10">
        Prediction History
      </h1>

      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h2 className="text-xl font-semibold text-[#1E293B] mb-6">
          Previous Predictions
        </h2>

        <input
          type="text"
          placeholder="Search by prediction ID, contract, or model..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-[480px] h-12 px-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] outline-none focus:border-[#0D9488]"
        />

        {loading && (
          <p className="mt-6 text-[#64748B]">
            Loading prediction history...
          </p>
        )}

        {error && (
          <p role="alert" className="mt-6 text-[#DC2626]">
            {error}
          </p>
        )}

        {!loading && !error && (
          <div className="overflow-x-auto mt-8">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-sm">
                  <th className="py-4">Prediction ID</th>
                  <th>Contract Type</th>
                  <th>Tenure</th>
                  <th>Churn Probability</th>
                  <th>Risk Level</th>
                  <th>Prediction Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredHistory.map((record) => {
                  const risk = getRiskLevel(
                    record.churn_probability
                  );

                  return (
                    <tr
                      key={record.id}
                      className="border-b border-[#E2E8F0] text-[#1E293B]"
                    >
                      <td className="py-5">
                        PRED-{String(record.id).padStart(3, "0")}
                      </td>

                      <td>{record.contract}</td>

                      <td>{record.tenure} months</td>

                      <td>
                        {(record.churn_probability * 100).toFixed(2)}%
                      </td>

                      <td>
                        <span
                          className="font-semibold"
                          style={{ color: riskColors[risk] }}
                        >
                          {risk}
                        </span>
                      </td>

                      <td>
                        {new Date(record.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredHistory.length === 0 && (
              <p className="text-center text-[#64748B] py-8">
                No prediction records found.
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
