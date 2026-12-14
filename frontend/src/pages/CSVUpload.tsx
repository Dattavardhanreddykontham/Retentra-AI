
import { useState, type ChangeEvent } from "react";
import Papa from "papaparse";

import {
  predictBatch,
  type PredictionInput,
  type BatchPrediction,
} from "../services/api";

// Define CSV row structure.
type CSVRow = Record<string, string>;

// Columns required by the trained ML model.
const requiredColumns = [
  "Contract",
  "tenure",
  "MonthlyCharges",
  "InternetService",
];

export default function CSVUpload() {
  // State management
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<CSVRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [results, setResults] = useState<BatchPrediction[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // --------------------------------------------------
  // 1. Handle CSV file selection and parsing
  // --------------------------------------------------

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setFileName(file.name);
    setRows([]);
    setColumns([]);
    setResults([]);
    setError("");

    // Allow selecting the same file again.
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

        const missingColumns = requiredColumns.filter(
          (column) => !headers.includes(column)
        );

        if (missingColumns.length > 0) {
          setError(
            `Missing required columns: ${missingColumns.join(", ")}`
          );
          return;
        }

        if (parsed.data.length === 0) {
          setError(
            "The CSV file contains no customer records."
          );
          return;
        }

        if (parsed.data.length > 500) {
          setError(
            "Maximum 500 customers per batch."
          );
          return;
        }

        setColumns(headers);
        setRows(parsed.data);
      },

      error: () => {
        setError(
          "Unable to read the selected CSV file."
        );
      },
    });
  }

  // --------------------------------------------------
  // 2. Determine customer risk level
  // --------------------------------------------------

  function getRiskLevel(
    probability: number
  ): "High" | "Medium" | "Low" {
    if (probability >= 0.7) {
      return "High";
    }

    if (probability >= 0.4) {
      return "Medium";
    }

    return "Low";
  }

  // --------------------------------------------------
  // 3. Generate retention recommendations
  // --------------------------------------------------

  function getRecommendation(
    probability: number
  ): string {
    if (probability >= 0.7) {
      return (
        "Prioritize customer outreach and consider a retention offer"
      );
    }

    if (probability >= 0.4) {
      return (
        "Monitor engagement and provide proactive customer support"
      );
    }

    return (
      "Maintain customer satisfaction with regular engagement"
    );
  }

  // Risk-level colors
  const riskColors = {
    High: "#DC2626",
    Medium: "#CA8A04",
    Low: "#0D9488",
  };

  // --------------------------------------------------
  // 4. Run batch churn prediction
  // --------------------------------------------------

  async function handleBatchPrediction() {
    setError("");
    setResults([]);

    if (rows.length === 0) {
      setError(
        "Please upload a valid CSV file first."
      );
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

    // Validate every customer record.
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];

      const contract =
        row.Contract?.trim() ?? "";

      const internetService =
        row.InternetService?.trim() ?? "";

      const tenureText =
        row.tenure?.trim() ?? "";

      const chargesText =
        row.MonthlyCharges?.trim() ?? "";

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
          `Invalid customer information in CSV row ${
            index + 2
          }. Check contract, tenure, monthly charges, and internet service.`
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
      // Send all validated customers to FastAPI.
      const response = await predictBatch(customers);

      // Store model-generated results.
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

  // --------------------------------------------------
  // 5. Download retention report as CSV
  // --------------------------------------------------

  function downloadRetentionReport() {
    if (results.length === 0) {
      return;
    }

    // Combine customer inputs and prediction results.
    const reportData = results.map((prediction) => {
      const customer = rows[prediction.row - 1];

      return {
        CustomerID:
          customer?.customerID ||
          `Row ${prediction.row}`,

        Contract:
          customer?.Contract ?? "",

        Tenure:
          customer?.tenure ?? "",

        MonthlyCharges:
          customer?.MonthlyCharges ?? "",

        InternetService:
          customer?.InternetService ?? "",

        ChurnProbability:
          `${(
            prediction.churn_probability * 100
          ).toFixed(2)}%`,

        RiskLevel:
          getRiskLevel(
            prediction.churn_probability
          ),

        PredictedChurn:
          prediction.predicted_churn
            ? "Yes"
            : "No",

        RecommendedAction:
          getRecommendation(
            prediction.churn_probability
          ),

        Model:
          prediction.model_name,
      };
    });

    // Convert the report into CSV format.
    // Escape spreadsheet formulas in user-provided values.
    const csv = Papa.unparse(reportData, {
      escapeFormulae: true,
    });

    // Create a downloadable file.
    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      "Retentra_AI_Retention_Report.csv";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // --------------------------------------------------
  // 6. Render CSV Upload page
  // --------------------------------------------------

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">

      {/* Page Heading */}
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
            Choose a CSV file containing customer records.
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

        {/* Selected Filename */}
        {fileName && (
          <p className="mt-4 text-[#1E293B]">
            Selected file: {fileName}
          </p>
        )}

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            className="mt-4 text-[#DC2626]"
          >
            {error}
          </p>
        )}

        {/* Batch Prediction Button */}
        <button
          type="button"
          onClick={handleBatchPrediction}
          disabled={
            loading ||
            rows.length === 0
          }
          className="mt-6 bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading
            ? "Generating Predictions..."
            : "Run Batch Prediction"}
        </button>

      </section>

      {/* CSV Data Preview */}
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
              {rows.length} records loaded.
              Showing the first 5.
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
                  {rows.slice(0, 5).map(
                    (row, index) => (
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
                    )
                  )}
                </tbody>

              </table>
            </div>
          </>
        )}

      </section>

      {/* Batch Prediction Results */}
      {results.length > 0 && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">

          <h2 className="text-xl font-semibold text-[#1E293B] mb-5">
            Batch Prediction Results
          </h2>

          <p className="text-[#64748B] mb-5">
            Successfully generated {results.length} predictions.
          </p>

          {/* NEW: Download Retention Report */}
          <button
            type="button"
            onClick={downloadRetentionReport}
            className="mb-6 bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E]"
          >
            Download Retention Report
          </button>

          {/* Prediction Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">

              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-sm">

                  <th className="py-4">
                    Customer ID
                  </th>

                  <th>
                    Churn Probability
                  </th>

                  <th>
                    Risk Level
                  </th>

                  <th>
                    Predicted Churn
                  </th>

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
                        {rows[
                          prediction.row - 1
                        ]?.customerID ||
                          `Row ${prediction.row}`}
                      </td>

                      <td className="text-[#1E293B]">
                        {(
                          prediction.churn_probability * 100
                        ).toFixed(2)}%
                      </td>

                      <td
                        className="font-semibold"
                        style={{
                          color: riskColors[risk],
                        }}
                      >
                        {risk}
                      </td>

                      <td className="text-[#1E293B]">
                        {prediction.predicted_churn
                          ? "Yes"
                          : "No"}
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>

          <p className="text-xs text-[#64748B] mt-5">
            Retention recommendations are generated
            using application-defined risk rules.
            They are not guaranteed to prevent churn.
          </p>

        </section>
      )}

    </main>
  );
}
