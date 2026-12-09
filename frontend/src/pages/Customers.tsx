
import { useEffect, useState, type FormEvent } from "react";

import {
  getCustomers,
  createCustomer,
  type Customer,
  type CustomerInput,
} from "../services/api";

const initialFormData: CustomerInput = {
  customer_id: "",
  contract: "Month-to-month",
  tenure: 0,
  monthly_charges: 0,
  internet_service: "Fiber optic",
};

export default function Customers() {
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<CustomerInput>({
    ...initialFormData,
  });

  // Fetch customers from FastAPI when the page loads.
  useEffect(() => {
    async function loadCustomers() {
      try {
        const data = await getCustomers();
        setCustomers(data);
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load customers."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCustomers();
  }, []);

  // Create a new customer using FastAPI.
  async function handleAddCustomer(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setFormError("");
    setSaving(true);

    try {
      const newCustomer = await createCustomer({
        ...formData,
        customer_id: formData.customer_id.trim(),
      });

      // Update the table without refreshing the browser.
      setCustomers((previous) => [...previous, newCustomer]);

      // Close and reset the form.
      setShowForm(false);
      setFormData({ ...initialFormData });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to create customer."
      );
    } finally {
      setSaving(false);
    }
  }

  // Search customers by Customer ID.
  const filteredCustomers = customers.filter((customer) =>
    customer.customer_id
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <main className="flex-1 min-w-0 bg-[#F8FAFC] p-8">

      {/* Page Header */}
      <div className="flex justify-between items-center mb-10 gap-4">
        <h1 className="text-[28px] font-bold text-[#1E293B]">
          Customer Management
        </h1>

        <button
          type="button"
          onClick={() => {
            setShowForm((previous) => !previous);
            setFormError("");
          }}
          className="bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E]"
        >
          {showForm ? "Cancel" : "+ Add Customer"}
        </button>
      </div>

      {/* Add Customer Form */}
      {showForm && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 mb-8">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-6">
            Add New Customer
          </h2>

          <form
            onSubmit={handleAddCustomer}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >

            {/* Customer ID */}
            <div>
              <label
                htmlFor="customerId"
                className="block mb-2 text-[#1E293B]"
              >
                Customer ID
              </label>

              <input
                id="customerId"
                type="text"
                required
                maxLength={50}
                value={formData.customer_id}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    customer_id: e.target.value,
                  })
                }
                placeholder="CUST-005"
                className="w-full border border-[#E2E8F0] rounded-lg p-3 outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Contract Type */}
            <div>
              <label
                htmlFor="contractType"
                className="block mb-2 text-[#1E293B]"
              >
                Contract Type
              </label>

              <select
                id="contractType"
                value={formData.contract}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contract: e.target.value,
                  })
                }
                className="w-full border border-[#E2E8F0] rounded-lg p-3 outline-none focus:border-[#0D9488]"
              >
                <option value="Month-to-month">
                  Month-to-month
                </option>
                <option value="One year">One year</option>
                <option value="Two year">Two year</option>
              </select>
            </div>

            {/* Tenure */}
            <div>
              <label
                htmlFor="customerTenure"
                className="block mb-2 text-[#1E293B]"
              >
                Tenure (Months)
              </label>

              <input
                id="customerTenure"
                type="number"
                min="0"
                max="120"
                step="1"
                required
                value={formData.tenure}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    tenure: Number(e.target.value),
                  })
                }
                className="w-full border border-[#E2E8F0] rounded-lg p-3 outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Monthly Charges */}
            <div>
              <label
                htmlFor="customerCharges"
                className="block mb-2 text-[#1E293B]"
              >
                Monthly Charges ($)
              </label>

              <input
                id="customerCharges"
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.monthly_charges}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    monthly_charges: Number(e.target.value),
                  })
                }
                className="w-full border border-[#E2E8F0] rounded-lg p-3 outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Internet Service */}
            <div>
              <label
                htmlFor="customerInternet"
                className="block mb-2 text-[#1E293B]"
              >
                Internet Service
              </label>

              <select
                id="customerInternet"
                value={formData.internet_service}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    internet_service: e.target.value,
                  })
                }
                className="w-full border border-[#E2E8F0] rounded-lg p-3 outline-none focus:border-[#0D9488]"
              >
                <option value="Fiber optic">Fiber optic</option>
                <option value="DSL">DSL</option>
                <option value="No">No</option>
              </select>
            </div>

            {/* Save Button */}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#0D9488] text-white px-6 py-3 rounded-lg hover:bg-[#0F766E] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>
            </div>
          </form>

          {/* Form Error */}
          {formError && (
            <p
              role="alert"
              className="mt-5 text-[#DC2626]"
            >
              {formError}
            </p>
          )}
        </section>
      )}

      {/* Customer Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">

        {/* Search Bar */}
        <input
          type="text"
          placeholder="Search Customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-[480px] h-12 px-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] outline-none focus:border-[#0D9488]"
        />

        {/* Loading State */}
        {loading && (
          <p className="mt-6 text-[#64748B]">
            Loading customers...
          </p>
        )}

        {/* API Loading Error */}
        {loadError && (
          <p role="alert" className="mt-6 text-[#DC2626]">
            {loadError}
          </p>
        )}

        {/* Customer Records */}
        {!loading && !loadError && (
          <div className="overflow-x-auto mt-8">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-sm">
                  <th className="py-4">Customer ID</th>
                  <th>Contract Type</th>
                  <th>Tenure</th>
                  <th>Monthly Charges</th>
                  <th>Internet Service</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-[#E2E8F0] text-[#1E293B]"
                  >
                    <td className="py-5">
                      {customer.customer_id}
                    </td>

                    <td>{customer.contract}</td>

                    <td>{customer.tenure} months</td>

                    <td>
                      ${customer.monthly_charges.toFixed(2)}
                    </td>

                    <td>{customer.internet_service}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Empty State */}
            {filteredCustomers.length === 0 && (
              <p className="text-center text-[#64748B] py-8">
                No customers found.
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
