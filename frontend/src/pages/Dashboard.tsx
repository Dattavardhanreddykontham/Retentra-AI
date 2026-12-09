
import { useEffect, useState } from "react";

import StatCard from "../components/StatCard";

import {
  getDashboardStats,
  type DashboardStats,
} from "../services/api";

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load dashboard statistics from FastAPI.
  useEffect(() => {
    async function loadDashboard() {
      try {
        const data = await getDashboardStats();
        setStats(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Loading state
  if (loading) {
    return (
      <main className="flex-1 bg-[#F8FAFC] p-8">
        <p className="text-[#64748B]">
          Loading dashboard statistics...
        </p>
      </main>
    );
  }

  // Error state
  if (error || !stats) {
    return (
      <main className="flex-1 bg-[#F8FAFC] p-8">
        <h1 className="text-[28px] font-bold mb-6">
          Dashboard Overview
        </h1>

        <p role="alert" className="text-[#DC2626]">
          {error || "No dashboard data available."}
        </p>
      </main>
    );
  }

  const totalPredictions = stats.total_predictions;

  // Convert counts into chart percentages.
  const riskData = [
    {
      label: "Low Risk",
      count: stats.risk_distribution.low,
      color: "#0D9488",
    },
    {
      label: "Medium Risk",
      count: stats.risk_distribution.medium,
      color: "#EAB308",
    },
    {
      label: "High Risk",
      count: stats.risk_distribution.high,
      color: "#DC2626",
    },
  ];

  const averageRisk = (
    stats.average_churn_probability * 100
  ).toFixed(2);

  return (
    <main className="flex-1 min-w-0 p-8 bg-[#F8FAFC]">

      {/* Dashboard Heading */}
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-10">
        Dashboard Overview
      </h1>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-10">
        <StatCard
          title="Total Customers"
          value={String(stats.total_customers)}
        />

        <StatCard
          title="High-Risk Predictions"
          value={String(stats.high_risk_predictions)}
          color="#DC2626"
        />

        <StatCard
          title="Avg. Churn Probability"
          value={`${averageRisk}%`}
          color="#0D9488"
        />
      </div>

      {/* Risk Distribution Chart */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 mb-8">

        <h2 className="text-xl font-semibold text-[#1E293B]">
          Prediction Risk Distribution
        </h2>

        <p className="text-sm text-[#64748B] mt-2">
          Based on {totalPredictions} saved predictions
        </p>

        {totalPredictions === 0 ? (
          <p className="text-[#64748B] py-16 text-center">
            No predictions available yet.
          </p>
        ) : (
          <div className="flex justify-around items-end h-72 mt-8 gap-6">
            {riskData.map((risk) => {
              const percentage =
                (risk.count / totalPredictions) * 100;

              return (
                <div
                  key={risk.label}
                  className="flex flex-col items-center justify-end h-full flex-1"
                >
                  <span className="mb-2 text-sm font-semibold text-[#1E293B]">
                    {percentage.toFixed(1)}%
                  </span>

                  <div
                    className="w-24 max-w-full rounded-t-lg"
                    style={{
                      height: `${percentage * 2.4}px`,
                      backgroundColor: risk.color,
                    }}
                  />

                  <span className="mt-3 text-sm text-[#64748B] text-center">
                    {risk.label}
                  </span>

                  <span className="text-xs text-[#94A3B8]">
                    {risk.count} predictions
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent High-Risk Predictions */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">

        <h2 className="text-xl font-semibold text-[#1E293B] mb-6">
          Recent High-Risk Predictions
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-3">Prediction ID</th>
                <th>Contract Type</th>
                <th>Churn Probability</th>
                <th>Prediction Date</th>
              </tr>
            </thead>

            <tbody>
              {stats.recent_high_risk.map((record) => (
                <tr
                  key={record.prediction_id}
                  className="border-b border-[#E2E8F0] text-[#1E293B]"
                >
                  <td className="py-4">
                    PRED-{String(record.prediction_id).padStart(3, "0")}
                  </td>

                  <td>{record.contract}</td>

                  <td className="font-semibold text-[#DC2626]">
                    {(record.churn_probability * 100).toFixed(2)}%
                  </td>

                  <td>
                    {new Date(record.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {stats.recent_high_risk.length === 0 && (
            <p className="text-center text-[#64748B] py-8">
              No high-risk predictions found.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
