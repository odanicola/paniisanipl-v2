"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  rejectionReason: string | null;

  receiptOriginalName: string;
  receiptMimeType: string;
  receiptSize: number;

  createdAt: string;
  updatedAt: string;

  user: {
    id: string;
    email: string;
    fullName?: string;
  };

  paymentTypes: {
    paymentType: PaymentType;
  }[];
};

export default function OfficerTransactionDetailPage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [transaction, setTransaction] = useState<Transaction | null>(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    loadTransaction();
  }, [id]);

  async function loadTransaction() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/officer/transactions/${id}`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load transaction.");
      }

      setTransaction(data.transaction);
    } catch (error) {
      console.error("Load transaction error:", error);

      setError(
        error instanceof Error ? error.message : "Unable to load transaction.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    if (!transaction) return;

    setProcessing(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/officer/transactions/${transaction.id}/approve`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to approve transaction.");
      }

      setSuccess("Payment approved successfully.");

      setTransaction((current) =>
        current
          ? {
              ...current,
              status: "approved",
              rejectionReason: null,
            }
          : current,
      );

      setShowApproveModal(false);
    } catch (error) {
      console.error("Approve transaction error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to approve transaction.",
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleReject() {
    const reason = rejectionReason.trim();

    if (!reason) {
      setError("Rejection reason is required.");
      return;
    }

    if (!transaction) {
      return;
    }

    setProcessing(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/officer/transactions/${transaction.id}/reject`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rejectionReason: reason,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to reject transaction.");
      }

      setSuccess("Payment rejected successfully.");

      setTransaction((current) =>
        current
          ? {
              ...current,
              status: "rejected",
              rejectionReason: reason,
            }
          : current,
      );

      setShowRejectModal(false);
      setRejectionReason("");
    } catch (error) {
      console.error("Reject transaction error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to reject transaction.",
      );
    } finally {
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-zinc-500">Loading transaction...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error && !transaction) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Link
            href="/dashboard/officer/transactions"
            className="text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            ← Back to Transactions
          </Link>

          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="text-sm font-semibold text-red-800">
              Unable to load transaction
            </p>

            <p className="mt-1 text-sm text-red-700">{error}</p>
          </div>
        </div>
      </main>
    );
  }

  if (!transaction) {
    return null;
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Back */}
        <Link
          href="/dashboard/officer/transactions"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Transactions
        </Link>

        {/* Header */}
        <div className="mt-6 mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">Officer</p>

            <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
              Transaction Detail
            </h1>

            <p className="mt-2 text-sm text-zinc-500">
              Review the submitted payment before taking action.
            </p>
          </div>

          <StatusBadge status={transaction.status} />
        </div>

        {/* Feedback */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
            <p className="text-sm font-medium text-green-800">{success}</p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Main */}
          <div className="space-y-6">
            {/* Payment Information */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-100 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">
                  Payment Information
                </h2>
              </div>

              <div className="grid gap-6 p-6 sm:grid-cols-2">
                <InfoItem
                  label="Amount"
                  value={`Rp ${Number(transaction.amount).toLocaleString(
                    "id-ID",
                  )}`}
                />

                <InfoItem
                  label="Transfer Date"
                  value={new Date(transaction.transferDate).toLocaleDateString(
                    "id-ID",
                    {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    },
                  )}
                />

                <InfoItem
                  label="Submitted"
                  value={new Date(transaction.createdAt).toLocaleDateString(
                    "id-ID",
                    {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    },
                  )}
                />

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                    Payment Type
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {transaction.paymentTypes.map(({ paymentType }) => (
                      <span
                        key={paymentType.id}
                        className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700"
                      >
                        {paymentType.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Resident */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-100 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">
                  Resident Information
                </h2>
              </div>

              <div className="p-6">
                <InfoItem
                  label="Name"
                  value={transaction.user.fullName ?? "—"}
                />

                <div className="mt-5">
                  <InfoItem label="Email" value={transaction.user.email} />
                </div>
              </div>
            </section>

            {/* Rejection Reason */}
            {transaction.status === "rejected" &&
              transaction.rejectionReason && (
                <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
                  <h2 className="font-semibold text-red-900">
                    Rejection Reason
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-red-700">
                    {transaction.rejectionReason}
                  </p>
                </section>
              )}

            {/* Actions */}
            {transaction.status === "pending" && (
              <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h2 className="font-semibold text-zinc-900">Review Payment</h2>

                <p className="mt-1 text-sm text-zinc-500">
                  Choose whether this payment should be approved or rejected.
                </p>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setShowApproveModal(true);
                    }}
                    disabled={processing}
                    className="flex-1 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Approve Payment
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setRejectionReason("");
                      setShowRejectModal(true);
                    }}
                    disabled={processing}
                    className="flex-1 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reject Payment
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Receipt */}
          <aside>
            <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-100 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">
                  Transfer Receipt
                </h2>

                <p className="mt-1 truncate text-xs text-zinc-500">
                  {transaction.receiptOriginalName}
                </p>
              </div>

              <div className="bg-zinc-100 p-4">
                <img
                  src={`/api/officer/transactions/${transaction.id}/receipt`}
                  alt="Transfer receipt"
                  className="w-full rounded-lg border border-zinc-200 bg-white object-contain shadow-sm"
                />
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-zinc-900">
              Reject Payment
            </h2>

            <p className="mt-2 text-sm text-zinc-500">
              Please provide a reason for rejecting this payment.
            </p>

            <div className="mt-5">
              <label
                htmlFor="rejectionReason"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                Rejection Reason
              </label>

              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                rows={4}
                placeholder="e.g. Receipt amount does not match the submitted amount."
                className="w-full resize-none rounded-xl border border-zinc-300 px-3 py-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                disabled={processing}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={processing}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing ? "Rejecting..." : "Reject Payment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <span className="text-xl text-green-600">✓</span>
              </div>

              <h2 className="mt-4 text-lg font-semibold text-zinc-900">
                Approve Payment?
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Are you sure you want to approve this payment? This action will
                mark the transaction as approved.
              </p>

              <div className="mt-5 rounded-xl bg-zinc-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-500">Amount</span>

                  <span className="font-semibold text-zinc-900">
                    Rp {Number(transaction.amount).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-zinc-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                disabled={processing}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleApprove}
                disabled={processing}
                className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing ? "Approving..." : "Yes, Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                <span className="text-xl text-red-600">!</span>
              </div>

              <h2 className="mt-4 text-lg font-semibold text-zinc-900">
                Reject Payment?
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Please provide a reason for rejecting this payment. The reason
                will be visible to the resident.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="rejectionReason"
                  className="mb-2 block text-sm font-medium text-zinc-700"
                >
                  Rejection Reason
                </label>

                <textarea
                  id="rejectionReason"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder="e.g. Receipt amount does not match the submitted amount."
                  className="w-full resize-none rounded-xl border border-zinc-300 px-3 py-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />

                <div className="mt-1 text-right text-xs text-zinc-400">
                  {rejectionReason.length}/500
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-zinc-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                disabled={processing}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={processing || !rejectionReason.trim()}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing ? "Rejecting..." : "Yes, Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium text-zinc-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Transaction["status"] }) {
  const config = {
    pending: {
      label: "Pending",
      className: "bg-yellow-100 text-yellow-700",
    },
    approved: {
      label: "Approved",
      className: "bg-green-100 text-green-700",
    },
    rejected: {
      label: "Rejected",
      className: "bg-red-100 text-red-700",
    },
  };

  const current = config[status];

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${current.className}`}
    >
      {current.label}
    </span>
  );
}
