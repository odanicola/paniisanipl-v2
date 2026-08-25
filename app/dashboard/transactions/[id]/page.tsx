"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TransactionStatus = "pending" | "approved" | "rejected";

type AuditAction = "created" | "approved" | "rejected";

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  status: TransactionStatus;

  receiptObjectKey: string;
  receiptOriginalName: string;
  receiptMimeType: string;
  receiptSize: number;

  rejectionReason: string | null;

  approvedAt: string | null;
  rejectedAt: string | null;

  createdAt: string;
  updatedAt: string;

  user: {
    id: string;
    fullName: string;
    email: string;
    houseNumber: string;
  };

  paymentTypes: {
    paymentType: {
      id: string;
      name: string;
    };
  }[];

  auditLogs: {
    id: string;
    action: AuditAction;
    previousStatus: TransactionStatus | null;
    newStatus: TransactionStatus | null;
    reason: string | null;
    createdAt: string;

    actor: {
      fullName: string;
      role: string;
    };
  }[];
};

export default function TransactionDetailPage() {
  const [transaction, setTransaction] = useState<Transaction | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [reviewing, setReviewing] = useState(false);

  const [reviewError, setReviewError] = useState("");

  const [reviewSuccess, setReviewSuccess] = useState("");

  const [showApproveDialog, setShowApproveDialog] = useState(false);

  const [showRejectDialog, setShowRejectDialog] = useState(false);

  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    loadTransaction();
  }, []);

  async function loadTransaction() {
    try {
      setLoading(true);
      setError("");

      const id = window.location.pathname.split("/").pop();

      if (!id) {
        throw new Error("Transaction ID is missing.");
      }

      const response = await fetch(`/api/officer/transactions/${id}`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load transaction.");
      }

      setTransaction(data.transaction);
    } catch (error) {
      console.error("Load transaction detail error:", error);

      setError(
        error instanceof Error ? error.message : "Unable to load transaction.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    if (!transaction) {
      return;
    }

    try {
      setReviewing(true);
      setReviewError("");
      setReviewSuccess("");

      const response = await fetch(
        `/api/officer/transactions/${transaction.id}/review`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "approved",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to approve transaction.");
      }

      setTransaction((current) =>
        current
          ? {
              ...current,
              status: "approved",
              approvedAt: new Date().toISOString(),
              rejectedAt: null,
              rejectionReason: null,
            }
          : current,
      );

      setReviewSuccess("Transaction approved successfully.");

      setShowApproveDialog(false);
    } catch (error) {
      console.error("Approve transaction error:", error);

      setReviewError(
        error instanceof Error
          ? error.message
          : "Unable to approve transaction.",
      );
    } finally {
      setReviewing(false);
    }
  }

  async function handleReject() {
    if (!transaction) {
      return;
    }

    const reason = rejectionReason.trim();

    if (!reason) {
      setReviewError("Please provide a rejection reason.");

      return;
    }

    if (reason.length > 1000) {
      setReviewError("Rejection reason must not exceed 1000 characters.");

      return;
    }

    try {
      setReviewing(true);
      setReviewError("");
      setReviewSuccess("");

      const response = await fetch(
        `/api/officer/transactions/${transaction.id}/review`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            action: "rejected",
            reason,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to reject transaction.");
      }

      setTransaction((current) =>
        current
          ? {
              ...current,
              status: "rejected",
              rejectedAt: new Date().toISOString(),
              rejectionReason: reason,
              approvedAt: null,
            }
          : current,
      );

      setReviewSuccess("Transaction rejected successfully.");

      setShowRejectDialog(false);
      setRejectionReason("");
    } catch (error) {
      console.error("Reject transaction error:", error);

      setReviewError(
        error instanceof Error
          ? error.message
          : "Unable to reject transaction.",
      );
    } finally {
      setReviewing(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />

            <p className="text-sm text-zinc-500">Loading transaction...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !transaction) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <h1 className="font-semibold text-red-900">
              Unable to load transaction
            </h1>

            <p className="mt-2 text-sm text-red-700">
              {error || "Transaction not found."}
            </p>

            <Link
              href="/dashboard/transactions"
              className="mt-4 inline-block text-sm font-medium text-red-800 underline"
            >
              Back to transactions
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back */}
        <div className="mb-6">
          <Link
            href="/dashboard/transactions"
            className="text-sm font-medium text-zinc-500 hover:text-zinc-900"
          >
            ← Back to transactions
          </Link>
        </div>

        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm text-zinc-500">Transaction</p>

            <h1 className="mt-1 break-all text-xl font-bold text-zinc-900">
              {transaction.id}
            </h1>
          </div>

          <StatusBadge status={transaction.status} />
          {reviewError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-700">{reviewError}</p>
            </div>
          )}

          {reviewSuccess && (
            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3">
              <p className="text-sm text-green-700">{reviewSuccess}</p>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Payment Information */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-200 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">
                  Payment Information
                </h2>
              </div>

              <div className="grid gap-6 px-6 py-6 sm:grid-cols-2">
                <InfoItem
                  label="Amount"
                  value={`Rp ${Number(transaction.amount).toLocaleString(
                    "id-ID",
                  )}`}
                  large
                />

                <InfoItem
                  label="Transfer Date"
                  value={formatDate(transaction.transferDate)}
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

                <InfoItem
                  label="Submitted"
                  value={formatDateTime(transaction.createdAt)}
                />
              </div>
            </section>

            {/* User */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-200 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">Submitted By</h2>
              </div>

              <div className="grid gap-6 px-6 py-6 sm:grid-cols-2">
                <InfoItem label="Name" value={transaction.user.fullName} />

                <InfoItem
                  label="House Number"
                  value={transaction.user.houseNumber}
                />

                <InfoItem label="Email" value={transaction.user.email} />
              </div>
            </section>

            {/* Receipt */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-200 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">Receipt</h2>

                <p className="mt-1 text-sm text-zinc-500">
                  {transaction.receiptOriginalName}
                </p>
              </div>

              <div className="p-6">
                <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                  <img
                    src={`/api/officer/transactions/${transaction.id}/receipt`}
                    alt={`Receipt ${transaction.receiptOriginalName}`}
                    className="mx-auto max-h-[700px] w-auto max-w-full object-contain"
                  />
                </div>
              </div>
            </section>

            {/* Rejection reason */}
            {transaction.status === "rejected" &&
              transaction.rejectionReason && (
                <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
                  <h2 className="font-semibold text-red-900">
                    Rejection Reason
                  </h2>

                  <p className="mt-2 text-sm text-red-700">
                    {transaction.rejectionReason}
                  </p>
                </section>
              )}

            {/* Audit Timeline */}
            <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <div className="border-b border-zinc-200 px-6 py-5">
                <h2 className="font-semibold text-zinc-900">Audit Timeline</h2>
              </div>

              <div className="px-6 py-6">
                {transaction.auditLogs.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No audit records found.
                  </p>
                ) : (
                  <div className="space-y-6">
                    {transaction.auditLogs.map((log) => (
                      <AuditItem key={log.id} log={log} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Status */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                Current Status
              </p>

              <div className="mt-3">
                <StatusBadge status={transaction.status} />
              </div>

              {transaction.status === "pending" && (
                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewError("");
                      setShowApproveDialog(true);
                    }}
                    disabled={reviewing || transaction.status !== "pending"}
                    className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Approve Transaction
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewError("");
                      setRejectionReason("");
                      setShowRejectDialog(true);
                    }}
                    disabled={reviewing || transaction.status !== "pending"}
                    className="w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reject Transaction
                  </button>
                </div>
              )}

              {transaction.status !== "pending" && (
                <p className="mt-4 text-xs text-zinc-500">
                  This transaction has already been processed.
                </p>
              )}
            </section>

            {/* Receipt metadata */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-zinc-900">Receipt File</h2>

              <div className="mt-4 space-y-4">
                <InfoItem
                  label="Filename"
                  value={transaction.receiptOriginalName}
                />

                <InfoItem label="Type" value={transaction.receiptMimeType} />

                <InfoItem
                  label="Size"
                  value={formatFileSize(transaction.receiptSize)}
                />
              </div>
            </section>
          </aside>
        </div>
      </div>
      {showApproveDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div>
              <h2
                id="approve-dialog-title"
                className="text-lg font-semibold text-zinc-900"
              >
                Approve Transaction?
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Are you sure you want to approve this transaction?
              </p>
            </div>

            <div className="mt-6 rounded-xl bg-zinc-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-500">Amount</span>

                <span className="font-semibold text-zinc-900">
                  Rp {Number(transaction.amount).toLocaleString("id-ID")}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm text-zinc-500">Status</span>

                <span className="text-sm font-medium text-yellow-700">
                  Pending
                </span>
              </div>
            </div>

            {reviewError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-700">{reviewError}</p>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowApproveDialog(false)}
                disabled={reviewing}
                className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleApprove}
                disabled={reviewing}
                className="flex-1 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reviewing ? "Approving..." : "Yes, Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div>
              <h2
                id="reject-dialog-title"
                className="text-lg font-semibold text-zinc-900"
              >
                Reject Transaction?
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Please provide a reason for rejecting this transaction.
              </p>
            </div>

            <div className="mt-5">
              <label
                htmlFor="rejectionReason"
                className="block text-sm font-medium text-zinc-700"
              >
                Rejection Reason
              </label>

              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(event) => {
                  setRejectionReason(event.target.value);

                  setReviewError("");
                }}
                rows={5}
                maxLength={1000}
                placeholder="Example: The transfer amount does not match the submitted payment."
                disabled={reviewing}
                className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 disabled:bg-zinc-50"
              />

              <div className="mt-1 flex justify-end">
                <span className="text-xs text-zinc-400">
                  {rejectionReason.length}/1000
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-zinc-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-500">Amount</span>

                <span className="font-semibold text-zinc-900">
                  Rp {Number(transaction.amount).toLocaleString("id-ID")}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm text-zinc-500">Current Status</span>

                <span className="text-sm font-medium text-yellow-700">
                  Pending
                </span>
              </div>
            </div>

            {reviewError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-700">{reviewError}</p>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRejectDialog(false);
                  setRejectionReason("");
                  setReviewError("");
                }}
                disabled={reviewing}
                className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={reviewing || !rejectionReason.trim()}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reviewing ? "Rejecting..." : "Reject Transaction"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function InfoItem({
  label,
  value,
  large = false,
}: {
  label: string;
  value: string;
  large?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </p>

      <p
        className={`mt-1 ${
          large
            ? "text-xl font-bold text-zinc-900"
            : "text-sm font-medium text-zinc-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: TransactionStatus }) {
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

function AuditItem({ log }: { log: Transaction["auditLogs"][number] }) {
  const actionConfig = {
    created: {
      label: "Transaction Created",
      className: "bg-zinc-100 text-zinc-700",
    },

    approved: {
      label: "Transaction Approved",
      className: "bg-green-100 text-green-700",
    },

    rejected: {
      label: "Transaction Rejected",
      className: "bg-red-100 text-red-700",
    },
  };

  const config = actionConfig[log.action];

  return (
    <div className="relative pl-8">
      <div className="absolute left-0 top-1 h-3 w-3 rounded-full bg-zinc-900" />

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-zinc-900">{config.label}</p>

          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${config.className}`}
          >
            {log.actor.role}
          </span>
        </div>

        <p className="mt-1 text-xs text-zinc-500">
          By {log.actor.fullName} · {formatDateTime(log.createdAt)}
        </p>

        {log.previousStatus && log.newStatus && (
          <p className="mt-2 text-xs text-zinc-600">
            Status: <span className="font-medium">{log.previousStatus}</span> →{" "}
            <span className="font-medium">{log.newStatus}</span>
          </p>
        )}

        {log.reason && (
          <div className="mt-3 rounded-lg bg-zinc-50 p-3">
            <p className="text-xs font-medium text-zinc-500">Reason</p>

            <p className="mt-1 text-sm text-zinc-700">{log.reason}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
