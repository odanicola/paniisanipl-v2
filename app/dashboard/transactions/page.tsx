"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TransactionStatus = "pending" | "approved" | "rejected";

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  status: TransactionStatus;
  rejectionReason: string | null;
  createdAt: string;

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
};

type FilterStatus = "all" | TransactionStatus;

export default function OfficerTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [filter, setFilter] = useState<FilterStatus>("all");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);

  const [totalTransactions, setTotalTransactions] = useState(0);

  const [searchInput, setSearchInput] = useState("");

  const LIMIT = 10;

  useEffect(() => {
    loadTransactions();
  }, [filter, page]);

  async function loadTransactions() {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (filter !== "all") {
        params.set("status", filter);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      params.set("page", String(page));
      params.set("limit", String(LIMIT));

      const response = await fetch(
        `/api/officer/transactions?${params.toString()}`,
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load transactions.");
      }

      setTransactions(data.transactions ?? []);

      setTotalPages(data.pagination?.totalPages ?? 1);

      setTotalTransactions(data.pagination?.total ?? 0);
    } catch (error) {
      console.error("Load officer transactions error:", error);

      setError(
        error instanceof Error ? error.message : "Unable to load transactions.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-medium text-zinc-500">Officer</p>

          <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
            Transactions
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            Review and manage resident payment submissions.
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["pending", "Pending"],
              ["approved", "Approved"],
              ["rejected", "Rejected"],
            ] as const
          ).map(([value, label]) => {
            const active = filter === value;

            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setFilter(value);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();

            setPage(1);
            setSearch(searchInput);
          }}
          className="mb-6 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search resident, email, or house number..."
            className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
          />

          <button
            type="submit"
            className="rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Search
          </button>

          {search && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setPage(1);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50"
            >
              Clear
            </button>
          )}
        </form>

        {/* Content */}
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8">
            <p className="text-sm text-zinc-500">Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
            <p className="font-medium text-zinc-900">No transactions found</p>

            <p className="mt-1 text-sm text-zinc-500">
              There are no transactions matching this filter.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Resident
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Amount
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Payment Type
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Transfer Date
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50"
                    >
                      {/* Resident */}
                      <td className="px-6 py-5">
                        <p className="font-medium text-zinc-900">
                          {transaction.user.fullName}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          House {transaction.user.houseNumber}
                        </p>
                      </td>

                      {/* Amount */}
                      <td className="px-6 py-5">
                        <p className="font-semibold text-zinc-900">
                          Rp{" "}
                          {Number(transaction.amount).toLocaleString("id-ID")}
                        </p>
                      </td>

                      {/* Payment type */}
                      <td className="px-6 py-5">
                        <div className="flex flex-wrap gap-1.5">
                          {transaction.paymentTypes.map(({ paymentType }) => (
                            <span
                              key={paymentType.id}
                              className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600"
                            >
                              {paymentType.name}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-5 text-sm text-zinc-600">
                        {new Date(transaction.transferDate).toLocaleDateString(
                          "id-ID",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-5">
                        <StatusBadge status={transaction.status} />
                      </td>

                      {/* Action */}
                      <td className="px-6 py-5 text-right">
                        <Link
                          href={`/dashboard/transactions/${transaction.id}`}
                          className="inline-flex rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loading && totalTransactions > 0 && (
                <div className="flex flex-col gap-4 border-t border-zinc-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-500">
                    Showing page{" "}
                    <span className="font-medium text-zinc-700">{page}</span> of{" "}
                    <span className="font-medium text-zinc-700">
                      {totalPages}
                    </span>{" "}
                    ({totalTransactions} transactions)
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                      className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={page >= totalPages || loading}
                      onClick={() =>
                        setPage((current) => Math.min(totalPages, current + 1))
                      }
                      className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function StatusBadge({ status }: { status: TransactionStatus }) {
  const styles = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  const labels = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
