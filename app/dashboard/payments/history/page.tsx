"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

type PaymentStatus = "pending" | "approved" | "rejected";

type PaymentType = {
  id: string;
  name: string;
};

type Transaction = {
  id: string;
  amount: string;
  transferDate: string;
  status: PaymentStatus;
  rejectionReason: string | null;

  paymentTypes: {
    paymentType: PaymentType;
  }[];
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export default function PaymentHistoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const dateFromParam = searchParams.get("dateFrom") ?? "";
  const dateToParam = searchParams.get("dateTo") ?? "";

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");

  const [dateFrom, setDateFrom] = useState(dateFromParam);
  const [dateTo, setDateTo] = useState(dateToParam);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [status, setStatus] = useState<
    "" | "pending" | "approved" | "rejected"
  >("");

  useEffect(() => {
    loadTransactions();
  }, [searchParams]);

  async function loadTransactions() {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      const page = Number(searchParams.get("page") ?? "1");

      const limit = Number(searchParams.get("limit") ?? "10");

      params.set("page", String(page));
      params.set("limit", String(limit));

      const searchParam = searchParams.get("search") ?? "";

      if (searchParam) {
        params.set("search", searchParam);
      }

      if (status) {
        params.set("status", status);
      }

      if (dateFromParam) {
        params.set("dateFrom", dateFromParam);
      }

      if (dateToParam) {
        params.set("dateTo", dateToParam);
      }

      const response = await fetch(`/api/transactions?${params.toString()}`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load payment history.");
      }

      setTransactions(data.transactions ?? []);

      setPagination(data.pagination);
    } catch (error) {
      console.error("Load payment history error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to load payment history.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleResetFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");

    router.push("/dashboard/payments/history");
  }

  function handleApplyFilters() {
    const params = new URLSearchParams();

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (status) {
      params.set("status", status);
    }

    if (dateFrom) {
      params.set("dateFrom", dateFrom);
    }

    if (dateTo) {
      params.set("dateTo", dateTo);
    }

    params.set("page", "1");

    router.push(`/dashboard/payments/history?${params.toString()}`);
  }

  function handlePageChange(page: number) {
    const params = new URLSearchParams(searchParams.toString());

    params.set("page", String(page));

    router.push(`/dashboard/payments/history?${params.toString()}`);
  }

  function getStatusLabel(status: PaymentStatus) {
    const labels = {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
    };

    return labels[status];
  }

  function getStatusClass(status: PaymentStatus) {
    const classes = {
      pending: "bg-yellow-100 text-yellow-700",
      approved: "bg-green-100 text-green-700",
      rejected: "bg-red-100 text-red-700",
    };

    return classes[status];
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}

        <div className="mb-8">
          <p className="text-sm font-medium text-blue-600">Payment</p>

          <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
            Payment History
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            View and track all your submitted payments.
          </p>
        </div>

        {/* Error */}

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">{error}</p>
          </div>
        )}

        {/* Filters */}

        <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Search */}
            <div className="lg:col-span-4">
              <label
                htmlFor="search"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                Search
              </label>

              <input
                id="search"
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by payment type..."
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Status */}
            <div>
              <label
                htmlFor="status"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                Status
              </label>

              <select
                id="status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as typeof status)
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Date From */}
            <div>
              <label
                htmlFor="dateFrom"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                From
              </label>

              <input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Date To */}
            <div>
              <label
                htmlFor="dateTo"
                className="mb-2 block text-sm font-medium text-zinc-700"
              >
                To
              </label>

              <input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={handleApplyFilters}
              className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
            >
              Apply Filters
            </button>
          </div>
        </section>

        {/* Table */}

        <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-6 py-5">
            <h2 className="font-semibold text-zinc-900">Transactions</h2>

            <p className="mt-1 text-sm text-zinc-500">
              {pagination.total} transaction
              {pagination.total !== 1 ? "s" : ""}
            </p>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />

              <p className="text-sm text-zinc-500">
                Loading payment history...
              </p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-zinc-700">
                No transactions found.
              </p>

              <p className="mt-1 text-sm text-zinc-500">
                Try changing your search or filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                    <tr>
                      <th className="px-6 py-4 font-medium">Payment</th>

                      <th className="px-6 py-4 font-medium">Amount</th>

                      <th className="px-6 py-4 font-medium">Transfer Date</th>

                      <th className="px-6 py-4 font-medium">Status</th>

                      <th className="px-6 py-4 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-zinc-100">
                    {transactions.map((transaction) => (
                      <tr
                        key={transaction.id}
                        className="transition hover:bg-zinc-50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-2">
                            {transaction.paymentTypes.map(({ paymentType }) => (
                              <span
                                key={paymentType.id}
                                className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600"
                              >
                                {paymentType.name}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-zinc-900">
                          Rp{" "}
                          {Number(transaction.amount).toLocaleString("id-ID")}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-zinc-600">
                          {new Date(
                            transaction.transferDate,
                          ).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusClass(
                              transaction.status,
                            )}`}
                          >
                            {getStatusLabel(transaction.status)}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/dashboard/payments/history/${transaction.id}`}
                            className="inline-flex rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-zinc-200 px-6 py-4">
                  <p className="text-sm text-zinc-500">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => handlePageChange(pagination.page - 1)}
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => handlePageChange(pagination.page + 1)}
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
