"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import ReceiptPreview from "@/app/dashboard/components/receipt-preview";

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  receiptObjectKey: string;
  receiptOriginalName: string;
  receiptMimeType: string;
  receiptSize: number;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  createdAt: string;
  updatedAt: string;

  paymentTypes: {
    paymentType: {
      id: string;
      name: string;
    };
  }[];

  auditLogs: {
    id: string;
    action: "created" | "approved" | "rejected";
    previousStatus: string | null;
    newStatus: string;
    createdAt: string;
    actor: {
      id: string;
      fullName: string;
      role: string;
    };
  }[];
};

export default function PaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [transaction, setTransaction] = useState<Transaction | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadTransaction();
  }, []);

  async function loadTransaction() {
    try {
      setLoading(true);
      setError("");

      const { id } = await params;

      const response = await fetch(`/api/transactions/${id}`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load payment detail.");
      }

      setTransaction(data.transaction);
    } catch (error) {
      console.error("Load transaction detail error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to load payment detail.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-4 h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />

            <p className="text-sm text-zinc-500">Loading payment detail...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !transaction) {
    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="text-sm font-semibold text-red-800">
              Unable to load payment
            </p>

            <p className="mt-1 text-sm text-red-700">
              {error || "Transaction not found."}
            </p>

            <Link
              href="/dashboard/payments/history"
              className="mt-5 inline-flex rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
            >
              Back to Payment History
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
            href="/dashboard/payments/history"
            className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
          >
            ← Back to Payment History
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">Payment Detail</p>

            <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
              Payment Submission
            </h1>

            <p className="mt-2 break-all text-xs text-zinc-400">
              Transaction ID: {transaction.id}
            </p>
          </div>

          <StatusBadge status={transaction.status} />
        </div>

        <div className="space-y-6">
          {/* Summary */}
          <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-zinc-900">
                Payment Information
              </h2>
            </div>

            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <DetailItem
                label="Amount"
                value={`Rp ${Number(transaction.amount).toLocaleString(
                  "id-ID",
                )}`}
                valueClassName="text-lg font-bold text-zinc-900"
              />

              <DetailItem
                label="Transfer Date"
                value={formatDate(transaction.transferDate)}
              />

              <DetailItem
                label="Submitted Date"
                value={formatDateTime(transaction.createdAt)}
              />

              <DetailItem
                label="Last Updated"
                value={formatDateTime(transaction.updatedAt)}
              />

              <div className="sm:col-span-2">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
                  Payment Type
                </p>

                <div className="flex flex-wrap gap-2">
                  {transaction.paymentTypes.map(({ paymentType }) => (
                    <span
                      key={paymentType.id}
                      className="rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700"
                    >
                      {paymentType.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Rejection */}
          {transaction.status === "rejected" && transaction.rejectionReason && (
            <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <p className="text-sm font-semibold text-red-800">
                Payment Rejected
              </p>

              <p className="mt-2 text-sm leading-6 text-red-700">
                {transaction.rejectionReason}
              </p>

              {transaction.rejectedAt && (
                <p className="mt-3 text-xs text-red-600">
                  Rejected on {formatDateTime(transaction.rejectedAt)}
                </p>
              )}
            </section>
          )}

          {/* Approved */}
          {transaction.status === "approved" && transaction.approvedAt && (
            <section className="rounded-2xl border border-green-200 bg-green-50 p-6">
              <p className="text-sm font-semibold text-green-800">
                Payment Approved
              </p>

              <p className="mt-1 text-sm text-green-700">
                Your payment has been successfully verified.
              </p>

              <p className="mt-3 text-xs text-green-600">
                Approved on {formatDateTime(transaction.approvedAt)}
              </p>
            </section>
          )}

          {/* Receipt */}
          <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-zinc-900">
                Transfer Receipt
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Receipt submitted with this payment.
              </p>
            </div>

            <div className="p-6">
              <div className="mb-4 flex flex-col gap-1">
                <p className="text-sm font-medium text-zinc-900">
                  {transaction.receiptOriginalName}
                </p>

                <p className="text-xs text-zinc-500">
                  {formatFileSize(transaction.receiptSize)}
                </p>
              </div>

              <ReceiptPreview
                objectKey={transaction.receiptObjectKey}
                mimeType={transaction.receiptMimeType}
              />
            </div>
          </section>

          {/* Audit Timeline */}
          <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-zinc-900">
                Payment Timeline
              </h2>
            </div>

            <div className="p-6">
              {transaction.auditLogs.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  No timeline information available.
                </p>
              ) : (
                <div className="space-y-6">
                  {transaction.auditLogs.map((log, index) => (
                    <div key={log.id} className="relative flex gap-4">
                      {index < transaction.auditLogs.length - 1 && (
                        <div className="absolute left-3 top-7 h-full w-px bg-zinc-200" />
                      )}

                      <div className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white">
                        ✓
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900">
                          {getAuditActionLabel(log.action)}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          {formatDateTime(log.createdAt)}
                        </p>

                        {log.actor && (
                          <p className="mt-1 text-xs text-zinc-400">
                            By {log.actor.fullName}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function DetailItem({
  label,
  value,
  valueClassName = "text-sm font-medium text-zinc-900",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </p>

      <p className={valueClassName}>{value}</p>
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

function getAuditActionLabel(action: string) {
  switch (action) {
    case "created":
      return "Payment submitted";

    case "approved":
      return "Payment approved";

    case "rejected":
      return "Payment rejected";

    default:
      return action;
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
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

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
