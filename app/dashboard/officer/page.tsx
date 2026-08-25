import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import OfficerStatistics from "../components/officer-statistics";
import PendingTransactions from "../components/pending-transactions";
import { prisma } from "@/lib/prisma";

export default async function OfficerDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "officer" && user.role !== "administrator") {
    redirect("/dashboard");
  }

  const pendingTransactions = await prisma.transaction.findMany({
    where: {
      status: "pending",
    },

    orderBy: {
      createdAt: "asc",
    },

    take: 5,

    select: {
      id: true,
      amount: true,
      transferDate: true,

      user: {
        select: {
          fullName: true,
          houseNumber: true,
        },
      },

      paymentTypes: {
        select: {
          paymentType: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  const pendingTransactionsForUI = pendingTransactions.map((transaction) => ({
    ...transaction,
    amount: Number(transaction.amount),
  }));

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-7xl px-6 py-10 mb-8">
        <h1 className="text-3xl font-semibold text-zinc-900">
          Officer Dashboard
        </h1>

        {/* Statistics */}

        {/* Transaction Trend */}

        {/* Pending Transactions */}
        <section className="mb-10">
          <div className="mb-4">
            <p className="mt-1 text-sm text-zinc-500">
              Overview of all payment submissions.
            </p>
          </div>

          <OfficerStatistics />
          <PendingTransactions transactions={pendingTransactionsForUI} />
        </section>
      </div>
    </main>
  );
}
