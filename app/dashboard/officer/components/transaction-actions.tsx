"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TransactionActionsProps = {
  transactionId: string;
  status: "pending" | "approved" | "rejected";
};

export default function TransactionActions({
  transactionId,
  status,
}: TransactionActionsProps) {
  const router = useRouter();

  const [showRejectModal, setShowRejectModal] = useState(false);

  const [rejectionReason, setRejectionReason] = useState("");

  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);

  const [error, setError] = useState<string | null>(null);

  async function handleApprove() {
    const confirmed = window.confirm(
      "Are you sure you want to approve this transaction?",
    );

    if (!confirmed) {
      return;
    }

    setLoading("approve");
    setError(null);

    try {
      const response = await fetch(
        `/api/officer/transactions/${transactionId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "approve",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to approve transaction.");
      }

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to approve transaction.",
      );
    } finally {
      setLoading(null);
    }
  }

  async function handleReject() {
    const reason = rejectionReason.trim();

    if (!reason) {
      setError("Please provide a rejection reason.");

      return;
    }

    if (reason.length > 1000) {
      setError("Rejection reason must not exceed 1000 characters.");

      return;
    }

    setLoading("reject");
    setError(null);

    try {
      const response = await fetch(
        `/api/officer/transactions/${transactionId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "reject",
            rejectionReason: reason,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to reject transaction.");
      }

      setShowRejectModal(false);
      setRejectionReason("");

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to reject transaction.",
      );
    } finally {
      setLoading(null);
    }
  }

  if (status !== "pending") {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-zinc-900">
          This transaction has already been processed.
        </p>

        <p className="mt-1 text-sm text-zinc-500">
          No further action is available.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-zinc-900">Review Transaction</h2>

        <p className="mt-2 text-sm leading-6 text-zinc-500">
          Verify the transaction details and receipt before approving or
          rejecting this payment.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleApprove}
            disabled={loading !== null}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === "approve" ? "Approving..." : "Approve Transaction"}
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowRejectModal(true);
            }}
            disabled={loading !== null}
            className="w-full rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reject Transaction
          </button>
        </div>
      </div>

      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                Reject Transaction
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Please provide a reason for rejecting this payment.
              </p>
            </div>

            <div className="mt-5">
              <label
                htmlFor="rejectionReason"
                className="text-sm font-medium text-zinc-700"
              >
                Rejection reason
              </label>

              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Example: Transfer amount does not match the submitted payment."
                rows={5}
                maxLength={1000}
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200"
              />

              <div className="mt-1 text-right text-xs text-zinc-400">
                {rejectionReason.length}/1000
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason("");
                  setError(null);
                }}
                disabled={loading !== null}
                className="flex-1 rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={loading !== null || !rejectionReason.trim()}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading === "reject" ? "Rejecting..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
