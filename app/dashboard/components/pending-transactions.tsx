import Link from "next/link";

type PendingTransaction = {
  id: string;
  amount: number;
  transferDate: string | Date;

  user: {
    fullName: string;
    houseNumber: string;
  };

  paymentTypes: {
    paymentType: {
      id: string;
      name: string;
    };
  }[];
};

type PendingTransactionsProps = {
  transactions: PendingTransaction[];
};

export default function PendingTransactions({
  transactions,
}: PendingTransactionsProps) {
  return (
    <section className="mt-6 rounded-2xl border border-zinc-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            Pending Transactions
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Transactions waiting for officer review.
          </p>
        </div>

        <Link
          href="/dashboard/officer/transactions?status=pending"
          className="text-sm font-medium text-zinc-700 transition hover:text-zinc-900"
        >
          View all →
        </Link>
      </div>

      {/* Empty state */}
      {transactions.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="font-medium text-zinc-900">No pending transactions</p>

          <p className="mt-1 text-sm text-zinc-500">
            All submitted transactions have been reviewed.
          </p>
        </div>
      ) : (
        /* Transaction list */
        <div className="divide-y divide-zinc-100">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Resident information */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-medium text-zinc-900">
                    {transaction.user.fullName}
                  </p>

                  <span className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-medium text-yellow-700">
                    Pending
                  </span>
                </div>

                <p className="mt-1 text-sm text-zinc-500">
                  House {transaction.user.houseNumber}
                </p>

                {/* Payment types */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {transaction.paymentTypes.map(({ paymentType }) => (
                    <span
                      key={paymentType.id}
                      className="rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-600"
                    >
                      {paymentType.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Amount + action */}
              <div className="flex items-center justify-between gap-5 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="font-semibold text-zinc-900">
                    Rp {Number(transaction.amount).toLocaleString("id-ID")}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    {new Date(transaction.transferDate).toLocaleDateString(
                      "id-ID",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      },
                    )}
                  </p>
                </div>

                <Link
                  href={`/dashboard/transactions/${transaction.id}`}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
