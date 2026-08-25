"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";

type PaymentType = {
  id: string;
  name: string;
};

type ExtractedData = {
  amount: number | null;
  transferDate: string | null;
};

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;

  paymentTypes: {
    paymentType: {
      id: string;
      name: string;
    };
  }[];
};

export default function PaymentsSubmissionPage() {
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);

  const [selectedPaymentTypeIds, setSelectedPaymentTypeIds] = useState<
    string[]
  >([]);

  const [receipt, setReceipt] = useState<File | null>(null);

  const [extracted, setExtracted] = useState<ExtractedData | null>(null);

  const [loading, setLoading] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    loadPaymentTypes();
  }, []);

  function handlePaymentTypeChange(event: ChangeEvent<HTMLInputElement>) {
    const paymentTypeId = event.target.value;

    setSelectedPaymentTypeIds((current) => {
      if (event.target.checked) {
        return [...current, paymentTypeId];
      }

      return current.filter((id) => id !== paymentTypeId);
    });

    setError("");
    setSuccess("");
  }

  function handleReceiptChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setReceipt(file);
    setExtracted(null);

    setError("");
    setSuccess("");
  }

  async function loadPaymentTypes() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/payment-types");

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load payment types.");
      }

      setPaymentTypes(data.paymentTypes ?? []);
    } catch (error) {
      console.error("Load payment types error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to load payment types.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyzeReceipt() {
    if (!receipt) {
      setError("Please select a receipt first.");
      return;
    }

    setAnalyzing(true);
    setError("");
    setSuccess("");
    setExtracted(null);

    try {
      const formData = new FormData();

      formData.append("receipt", receipt);

      const response = await fetch("/api/receipts/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to analyze receipt.");
      }

      setExtracted(data.extracted ?? null);

      if (
        data.extracted?.amount === null ||
        data.extracted?.transferDate === null
      ) {
        setError(
          "Some information could not be extracted. Please verify it manually.",
        );
      }
    } catch (error) {
      console.error("Analyze receipt error:", error);

      setError(
        error instanceof Error ? error.message : "Unable to analyze receipt.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (selectedPaymentTypeIds.length === 0) {
      setError("Please select at least one payment type.");
      return;
    }

    if (!receipt) {
      setError("Please select a receipt.");
      return;
    }

    if (!extracted) {
      setError("Please analyze the receipt first.");
      return;
    }

    if (extracted.amount === null || extracted.amount <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }

    if (!extracted.transferDate) {
      setError("Please enter the transfer date.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("amount", String(extracted.amount));

      formData.append("transferDate", extracted.transferDate);

      formData.append("paymentTypeIds", JSON.stringify(selectedPaymentTypeIds));

      formData.append("receipt", receipt);

      const response = await fetch("/api/transactions", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to submit payment.");
      }

      console.log("Transaction created:", data.transaction);

      setSuccess("Payment submitted successfully.");

      setSelectedPaymentTypeIds([]);

      setReceipt(null);

      setExtracted(null);

      const fileInput = document.getElementById(
        "receipt",
      ) as HTMLInputElement | null;

      if (fileInput) {
        fileInput.value = "";
      }
    } catch (error) {
      console.error("Submit payment error:", error);

      setError(
        error instanceof Error ? error.message : "Unable to submit payment.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Submit Payment
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            Upload your transfer receipt and submit your payment for
            verification.
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex gap-3">
              <div className="mt-0.5 text-red-600">⚠</div>

              <div>
                <p className="text-sm font-semibold text-red-800">
                  Something went wrong
                </p>

                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4">
            <div className="flex gap-3">
              <div className="mt-0.5 text-green-600">✓</div>

              <div>
                <p className="text-sm font-semibold text-green-800">
                  Payment submitted
                </p>

                <p className="mt-1 text-sm text-green-700">{success}</p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />

            <p className="text-sm text-zinc-500">Loading payment types...</p>
          </div>
        ) : (
          <>
            {/* Submit Payment Card */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1 */}
              <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                <div className="border-b border-zinc-100 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <StepNumber number="1" />

                    <div>
                      <h2 className="font-semibold text-zinc-900">
                        Payment Type
                      </h2>

                      <p className="mt-1 text-sm text-zinc-500">
                        Select one or more payment types.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {paymentTypes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center">
                      <p className="text-sm text-zinc-500">
                        No payment types available.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {paymentTypes.map((paymentType) => {
                        const selected = selectedPaymentTypeIds.includes(
                          paymentType.id,
                        );

                        return (
                          <label
                            key={paymentType.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                              selected
                                ? "border-zinc-900 bg-zinc-50"
                                : "border-zinc-200 hover:border-zinc-400"
                            }`}
                          >
                            <input
                              type="checkbox"
                              value={paymentType.id}
                              checked={selected}
                              onChange={handlePaymentTypeChange}
                              className="h-4 w-4 rounded border-zinc-300"
                            />

                            <span className="text-sm font-medium text-zinc-800">
                              {paymentType.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Step 2 */}
              <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                <div className="border-b border-zinc-100 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <StepNumber number="2" />

                    <div>
                      <h2 className="font-semibold text-zinc-900">
                        Transfer Receipt
                      </h2>

                      <p className="mt-1 text-sm text-zinc-500">
                        Upload your bank transfer receipt.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <label
                    htmlFor="receipt"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center transition hover:border-zinc-500 hover:bg-zinc-100"
                  >
                    <div className="mb-3 text-3xl">↑</div>

                    <p className="text-sm font-medium text-zinc-800">
                      Click to upload receipt
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      JPG or PNG, maximum 5 MB
                    </p>

                    <input
                      id="receipt"
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handleReceiptChange}
                      className="hidden"
                    />
                  </label>

                  {receipt && (
                    <div className="mt-4 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {receipt.name}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          {(receipt.size / 1024).toFixed(1)} KB
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleAnalyzeReceipt}
                        disabled={analyzing || submitting}
                        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {analyzing ? "Analyzing..." : "Analyze Receipt"}
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Step 3 */}
              {extracted && (
                <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                  <div className="border-b border-zinc-100 px-6 py-5">
                    <div className="flex items-center gap-3">
                      <StepNumber number="3" />

                      <div>
                        <h2 className="font-semibold text-zinc-900">
                          Verify Payment
                        </h2>

                        <p className="mt-1 text-sm text-zinc-500">
                          Check the information extracted from your receipt.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-5 p-6 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="amount"
                        className="mb-2 block text-sm font-medium text-zinc-700"
                      >
                        Amount
                      </label>

                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
                          Rp
                        </span>

                        <input
                          id="amount"
                          type="number"
                          min="1"
                          step="0.01"
                          value={extracted.amount ?? ""}
                          onChange={(event) => {
                            const value = event.target.value;

                            setExtracted((current) =>
                              current
                                ? {
                                    ...current,
                                    amount: value === "" ? null : Number(value),
                                  }
                                : current,
                            );
                          }}
                          className="w-full rounded-xl border border-zinc-300 bg-white py-3 pl-10 pr-4 text-sm text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="transferDate"
                        className="mb-2 block text-sm font-medium text-zinc-700"
                      >
                        Transfer Date
                      </label>

                      <input
                        id="transferDate"
                        type="date"
                        value={extracted.transferDate ?? ""}
                        onChange={(event) => {
                          setExtracted((current) =>
                            current
                              ? {
                                  ...current,
                                  transferDate: event.target.value || null,
                                }
                              : current,
                          );
                        }}
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* Step 4 */}
              {extracted && (
                <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                  <div className="border-b border-zinc-100 px-6 py-5">
                    <div className="flex items-center gap-3">
                      <StepNumber number="4" />

                      <div>
                        <h2 className="font-semibold text-zinc-900">
                          Submit Payment
                        </h2>

                        <p className="mt-1 text-sm text-zinc-500">
                          Review everything before submitting.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        Ready to submit?
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Your payment will be reviewed by an officer.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || analyzing}
                      className="rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? "Submitting..." : "Confirm & Submit"}
                    </button>
                  </div>
                </section>
              )}
            </form>
          </>
        )}
      </div>
    </main>
  );
}

function StepNumber({ number }: { number: string }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
      {number}
    </div>
  );
}
