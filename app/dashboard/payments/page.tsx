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

export default function PaymentsPage() {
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

    // New receipt means we need
    // to analyze it again.
    setExtracted(null);

    setError("");
    setSuccess("");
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
          "Some information could not be extracted. Please enter it manually.",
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

      // Reset form.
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
    <main>
      <h1>Submit Payment</h1>

      <p>Upload your transfer receipt and submit your payment.</p>

      {error && (
        <div>
          <strong>Error:</strong> {error}
        </div>
      )}

      {success && (
        <div>
          <strong>Success:</strong> {success}
        </div>
      )}

      {loading ? (
        <p>Loading payment types...</p>
      ) : (
        <form onSubmit={handleSubmit}>
          {/* -------------------------------- */}
          {/* Payment Type                     */}
          {/* -------------------------------- */}

          <section>
            <h2>1. Payment Type</h2>

            <p>Select the payment type for this payment.</p>

            {paymentTypes.length === 0 ? (
              <p>No payment types available.</p>
            ) : (
              paymentTypes.map((paymentType) => (
                <div key={paymentType.id}>
                  <label>
                    <input
                      type="checkbox"
                      value={paymentType.id}
                      checked={selectedPaymentTypeIds.includes(paymentType.id)}
                      onChange={handlePaymentTypeChange}
                    />{" "}
                    {paymentType.name}
                  </label>
                </div>
              ))
            )}
          </section>

          {/* -------------------------------- */}
          {/* Receipt Upload                   */}
          {/* -------------------------------- */}

          <section>
            <h2>2. Transfer Receipt</h2>

            <p>Upload your bank transfer receipt.</p>

            <input
              id="receipt"
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleReceiptChange}
            />

            <p>JPG or PNG, maximum 5 MB.</p>

            {receipt && (
              <div>
                <p>
                  <strong>File:</strong> {receipt.name}
                </p>

                <p>
                  <strong>Size:</strong> {(receipt.size / 1024).toFixed(1)} KB
                </p>

                <button
                  type="button"
                  onClick={handleAnalyzeReceipt}
                  disabled={analyzing || submitting}
                >
                  {analyzing ? "Analyzing..." : "Analyze Receipt"}
                </button>
              </div>
            )}
          </section>

          {/* -------------------------------- */}
          {/* OCR Result                       */}
          {/* -------------------------------- */}

          {extracted && (
            <section>
              <h2>3. Verify Payment</h2>

              <p>Please verify the information extracted from your receipt.</p>

              <div>
                <label htmlFor="amount">Amount</label>

                <br />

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
                />
              </div>

              <br />

              <div>
                <label htmlFor="transferDate">Transfer Date</label>

                <br />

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
                />
              </div>
            </section>
          )}

          {/* -------------------------------- */}
          {/* Submit                           */}
          {/* -------------------------------- */}

          {extracted && (
            <section>
              <h2>4. Submit</h2>

              <button type="submit" disabled={submitting || analyzing}>
                {submitting ? "Submitting..." : "Confirm & Submit"}
              </button>
            </section>
          )}
        </form>
      )}
    </main>
  );
}
