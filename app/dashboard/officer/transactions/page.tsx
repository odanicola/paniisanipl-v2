"use client";

import { useEffect, useState } from "react";

type PaymentType = {
  id: string;
  name: string;
};

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;

  user: {
    id: string;
    fullName: string;
    email: string;
    houseNumber: string;
  };

  paymentTypes: {
    paymentType: PaymentType;
  }[];
};

export default function OfficerTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [processingId, setProcessingId] = useState<string | null>(null);

  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  async function loadTransactions() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/officer/transactions");

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load transactions.");
      }

      setTransactions(data.transactions ?? []);
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error ? error.message : "Unable to load transactions.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(transactionId: string) {
    const confirmed = window.confirm("Approve this payment?");

    if (!confirmed) {
      return;
    }

    await updateTransaction(transactionId, "approve");
  }

  async function handleReject(transactionId: string) {
    const confirmed = window.confirm("Reject this payment?");

    if (!confirmed) {
      return;
    }

    await updateTransaction(transactionId, "reject");
  }

  async function updateTransaction(
    transactionId: string,
    action: "approve" | "reject",
  ) {
    try {
      setProcessingId(transactionId);

      setError("");

      const response = await fetch(
        `/api/officer/transactions/${transactionId}/${action}`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? `Unable to ${action} transaction.`);
      }

      /*
       * Remove the transaction from the
       * pending list because its status
       * is no longer pending.
       */
      setTransactions((current) =>
        current.filter((transaction) => transaction.id !== transactionId),
      );
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : `Unable to ${action} transaction.`,
      );
    } finally {
      setProcessingId(null);
    }
  }

  function formatAmount(amount: string) {
    const value = Number(amount);

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  }

  function handleViewReceipt(transactionId: string) {
    const url = `/api/officer/transactions/${transactionId}/receipt`;

    setReceiptUrl(url);
  }

  return (
    <main className="mx-auto max-w-6xl p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Payment Approvals</h1>

        <p className="mt-1 text-sm text-gray-500">
          Review and process pending resident payments.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-center">
          <p className="text-sm text-gray-500">Loading pending payments...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
          <h2 className="text-lg font-semibold">No pending payments</h2>

          <p className="mt-2 text-sm text-gray-500">
            There are currently no payments waiting for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((transaction) => {
            const isProcessing = processingId === transaction.id;

            return (
              <article
                key={transaction.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-4">
                    <div>
                      <h2 className="font-semibold">
                        {transaction.user.fullName}
                      </h2>

                      <p className="text-sm text-gray-500">
                        House {transaction.user.houseNumber}
                        {" · "}
                        {transaction.user.email}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                          Amount
                        </p>

                        <p className="mt-1 font-semibold">
                          {formatAmount(transaction.amount)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                          Transfer Date
                        </p>

                        <p className="mt-1">
                          {formatDate(transaction.transferDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                          Payment Type
                        </p>

                        <div className="mt-1 flex flex-wrap gap-1">
                          {transaction.paymentTypes.map(({ paymentType }) => (
                            <span
                              key={paymentType.id}
                              className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700"
                            >
                              {paymentType.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleViewReceipt(transaction.id)}
                      className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      View Receipt
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleReject(transaction.id)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isProcessing ? "Processing..." : "Reject"}
                    </button>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleApprove(transaction.id)}
                      className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isProcessing ? "Processing..." : "Approve"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {receiptUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative max-h-[90vh] max-w-4xl rounded-xl bg-white p-4 shadow-xl">
            <button
              type="button"
              onClick={() => setReceiptUrl(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-white px-3 py-1 text-sm font-medium shadow"
            >
              Close
            </button>

            <img
              src={receiptUrl}
              alt="Payment receipt"
              className="max-h-[80vh] max-w-full rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </main>
  );
}
