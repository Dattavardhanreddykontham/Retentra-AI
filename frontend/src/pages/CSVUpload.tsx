
import { useState, type ChangeEvent } from "react";
import Papa from "papaparse";

import {
  predictBatch,
  type PredictionInput,
  type BatchPrediction,
} from "../services/api";

type CSVRow = Record<string, string>;

const requiredColumns = [
  "Contract",
  "tenure",
  "MonthlyCharges",
  "InternetService",
];

export default function CSVUpload() {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<CSVRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [results, setResults] = useState<BatchPrediction[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setFileName(file.name);
    setRows([]);
    setColumns([]);
    setResults([]);
    setError("");

    // Allow the same file to be selected again.
    event.target.value = "";

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a CSV file.");
      return;
    }

    Papa.parse<CSVRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        if (parsed.errors.length > 0) {
          setError("Unable to parse the CSV file.");
          return;
        }

        const headers = parsed.meta.fields ?? [];

        const missing = requiredColumns.filter(
          (column) => !headers.includes(column)
        );

        if (missing.length > 0) {
          setError(
            `Missing required columns: ${missing.join(", ")}`
          );
          return;
        }

        if (parsed.data.length === 0) {
          setError("The CSV file contains no customer records.");
          return;
        }

        if (parsed.data.length > 500) {
          setError("Maximum 500 customers per batch.");
          return;
        }

        setColumns(headers);
        setRows(parsed.data);
      },
      error: () => {
        setError("Unable to read the selected CSV file.");
      },
    });
  }

  async function handleBatchPrediction() {
    setError("");
    setResults([]);

    if (rows.length === 0) {
      setError("Please upload a valid CSV file first.");
      return;
    }

    const validContracts = [
      "Month-to-month",
      "One year",
      "Two year",
    ];

    const validInternetServices = [
      "Fiber optic",
      "DSL",
      "No",
    ];

    const customers: PredictionInput[] = [];

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];

      const contract = row.Contract?.trim() ?? "";
      const internetService = row.InternetService?.trim() ?? "";
      const tenureText = row.tenure?.trim() ?? "";
      const chargesText = row.MonthlyCharges?.trim() ?? "";

      const tenure = Number(tenureText);
      const monthlyCharges = Number(chargesText);

      if (
        !validContracts.includes(contract) ||
        !validInternetServices.includes(internetService) ||
        tenureText === "" ||
        chargesText === "" ||
        !Number.isInteger(tenure) ||
        tenure < 0 ||
        tenure > 120 ||
        !Number.isFinite(monthlyCharges) ||
        monthlyCharges < 0
      ) {
        setError(
          `Invalid customer information in CSV row ${index + 2}. Check contract, tenure, monthly charges, and internet service.`
        );
        return;
      }

      customers.push({
        contract,
        tenure,
        monthly_charges: monthlyCharges,
        internet_service: internetService,
      });
    }

    setLoading(true);

    try {
      const response = await predictBatch(customers);
      setResults(response.predictions);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate batch predictions."
      );
    } finally {
      setLoading(false);
    }
  }

  function getRiskLevel(probability: number) {
    if (probability >= 0.7) return "High";
    if (probability >= 0.4) return "Medium";
    return "Low";
  }

  const riskColors: Record<string, string> = {
    High: "#DC2626",
    Medium: "#CA8A04",
    Low: "#0D9488",
  };

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">
      <h1 className="text-[28px] font-bold text-[#1E293B] mb-10">
        CSV Upload
      </h1>

      {/* CSV Upload Section */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-8 mb-8">
        <h2 className="text-xl font-semibold text-[#1E293B] mb-5">
          Upload Customer Data
        </h2>

        <label className="block border-2 border-dashed border-[#CBD5E1] rounded-xl p-10 text-center cursor-pointer hover:border-[#0D9488]">
          <p className="text-[#64748B] mb-4">
            Choose a CSV file containing customer records
          </p>

          <span className="inline-block bg-[#0D9488] text-white px-6 py-3 rounded-lg">
            Choose CSV File
          </span>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            disabled={loading}
            className="sr-only"
          />
        </label>

        {fileName && (
          <p className="mt-4 text-[#1E293B]">
            Selected file: {fileName}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-4 text-[#DC2626]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleBatchPrediction}
          disabled={loading || rows.length === 0}
          className="mt-6 bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Generating Predictions..." : "Run Batch Prediction"}
        </button>
      </section>

      {/* Uploaded CSV Preview */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 mb-8">
        <h2 className="text-xl font-semibold text-[#1E293B] mb-5">
          CSV Data Preview
        </h2>

        {rows.length === 0 ? (
          <p className="text-[#64748B]">
            No CSV data uploaded yet.
          </p>
        ) : (
          <>
            <p className="text-sm text-[#64748B] mb-4">
              {rows.length} records loaded. Showing the first 5.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#E2E8F0]">
                    {columns.map((column) => (
                      <th
                        key={column}
                        className="px-4 py-3 text-[#64748B] text-sm"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {rows.slice(0, 5).map((row, index) => (
                    <tr
                      key={index}
                      className="border-b border-[#E2E8F0]"
                    >
                      {columns.map((column) => (
                        <td
                          key={column}
                          className="px-4 py-3 text-[#1E293B]"
                        >
                          {row[column] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* ML Batch Results */}
      {results.length > 0 && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-5">
            Batch Prediction Results
          </h2>

          <p className="text-[#64748B] mb-5">
            Successfully generated {results.length} predictions.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-sm">
                  <th className="py-4">Customer ID</th>
                  <th>Churn Probability</th>
                  <th>Risk Level</th>
                  <th>Predicted Churn</th>
                </tr>
              </thead>

              <tbody>
                {results.map((prediction) => {
                  const risk = getRiskLevel(
                    prediction.churn_probability
                  );

                  return (
                    <tr
                      key={prediction.row}
                      className="border-b border-[#E2E8F0]"
                    >
                      <td className="py-4 text-[#1E293B]">
                        {rows[prediction.row - 1]?.customerID ||
                          `Row ${prediction.row}`}
                      </td>

                      <td>
                        {(prediction.churn_probability * 100).toFixed(2)}%
                      </td>

                      <td
                        className="font-semibold"
                        style={{ color: riskColors[risk] }}
                      >
                        {risk}
                      </td>

                      <td>
                        {prediction.predicted_churn ? "Yes" : "No"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
