"use client";

import { useEffect, useState } from "react";

type TrendItem = {
  date: string;
  count: number;
};

type Statistics = {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
  processed: number;
  approvalRate: number;
  rejectionRate: number;
  pendingRate: number;
  trend: TrendItem[];
};

export default function OfficerStatistics() {
  const [statistics, setStatistics] = useState<Statistics | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStatistics() {
      try {
        const response = await fetch("/api/officer/dashboard", {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load dashboard statistics.");
        }

        setStatistics(data.statistics);
      } catch (error) {
        console.error("Failed to load officer statistics:", error);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard statistics.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadStatistics();
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatisticsCardSkeleton />
        <StatisticsCardSkeleton />
        <StatisticsCardSkeleton />
        <StatisticsCardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-700">{error}</p>
      </div>
    );
  }

  if (!statistics) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatisticsCard
          title="Pending"
          value={statistics.pending}
          description="Awaiting review"
          accent="amber"
        />

        <StatisticsCard
          title="Approved"
          value={statistics.approved}
          description="Successfully approved"
          accent="emerald"
        />

        <StatisticsCard
          title="Rejected"
          value={statistics.rejected}
          description="Rejected submissions"
          accent="red"
        />

        <StatisticsCard
          title="Total"
          value={statistics.total}
          description="All submissions"
          accent="zinc"
        />
      </div>

      {/* <div>
        <div className="mb-4">
          <h3 className="text-base font-semibold text-zinc-900">
            Processing Overview
          </h3>

          <p className="mt-1 text-sm text-zinc-500">
            Approval and rejection performance.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <RateCard
            title="Approval Rate"
            value={statistics.approvalRate}
            description={`${statistics.approved} approved of ${statistics.processed} processed`}
          />

          <RateCard
            title="Rejection Rate"
            value={statistics.rejectionRate}
            description={`${statistics.rejected} rejected of ${statistics.processed} processed`}
          />

          <RateCard
            title="Pending Rate"
            value={statistics.pendingRate}
            description={`${statistics.pending} pending of ${statistics.total} total`}
          />
        </div>
      </div>

      <TransactionTrend data={statistics.trend} /> */}
    </div>
  );
}

function TransactionTrend({ data }: { data: TrendItem[] }) {
  const maxCount = Math.max(...data.map((item) => item.count), 1);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-base font-semibold text-zinc-900">
          Transaction Trend
        </h3>

        <p className="mt-1 text-sm text-zinc-500">
          Payment submissions over the last 7 days.
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="flex h-64 gap-3">
            {/* Y-axis */}
            <div className="flex w-8 flex-col justify-between pb-7 text-right text-xs text-zinc-400">
              <span>{maxCount}</span>

              <span>{Math.round(maxCount * 0.75)}</span>

              <span>{Math.round(maxCount * 0.5)}</span>

              <span>{Math.round(maxCount * 0.25)}</span>

              <span>0</span>
            </div>

            {/* Chart */}
            <div className="relative flex flex-1 items-end gap-3 border-b border-zinc-200">
              {/* Grid lines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-full">
                <div className="absolute inset-x-0 top-0 border-t border-dashed border-zinc-100" />

                <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-zinc-100" />

                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-100" />

                <div className="absolute inset-x-0 top-3/4 border-t border-dashed border-zinc-100" />
              </div>

              {data.map((item) => {
                const height = (item.count / maxCount) * 100;

                return (
                  <div
                    key={item.date}
                    className="relative flex h-full flex-1 flex-col justify-end"
                  >
                    {/* Value */}
                    {item.count > 0 && (
                      <div className="mb-2 text-center text-xs font-medium text-zinc-600">
                        {item.count}
                      </div>
                    )}

                    {/* Bar */}
                    <div
                      className="relative z-10 w-full rounded-t-lg bg-zinc-900 transition-all hover:bg-zinc-700"
                      style={{
                        height: item.count === 0 ? "2px" : `${height}%`,
                      }}
                    />

                    {/* Date */}
                    <div className="absolute -bottom-7 left-0 right-0 text-center text-xs text-zinc-400">
                      {formatTrendDate(item.date)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function formatTrendDate(date: string): string {
  const parsedDate = new Date(`${date}T00:00:00`);

  return parsedDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
  });
}

function RateCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-zinc-500">{title}</p>

      <p className="mt-2 text-3xl font-semibold text-zinc-900">{value}%</p>

      <p className="mt-2 text-xs text-zinc-500">{description}</p>
    </div>
  );
}

function StatisticsCard({
  title,
  value,
  description,
  accent,
}: {
  title: string;
  value: number;
  description: string;
  accent: "amber" | "emerald" | "red" | "zinc";
}) {
  const accentStyles = {
    amber: {
      border: "border-amber-200",
      value: "text-amber-700",
      background: "bg-amber-50",
    },
    emerald: {
      border: "border-emerald-200",
      value: "text-emerald-700",
      background: "bg-emerald-50",
    },
    red: {
      border: "border-red-200",
      value: "text-red-700",
      background: "bg-red-50",
    },
    zinc: {
      border: "border-zinc-200",
      value: "text-zinc-900",
      background: "bg-zinc-50",
    },
  };

  const styles = accentStyles[accent];

  return (
    <div
      className={`rounded-2xl border bg-white p-6 shadow-sm ${styles.border}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>

          <p className={`mt-2 text-3xl font-semibold ${styles.value}`}>
            {value}
          </p>

          <p className="mt-2 text-xs text-zinc-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

function StatisticsCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="h-4 w-20 animate-pulse rounded bg-zinc-200" />

      <div className="mt-3 h-9 w-12 animate-pulse rounded bg-zinc-200" />
    </div>
  );
}
