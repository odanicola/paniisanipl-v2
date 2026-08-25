import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "officer") {
    redirect("/dashboard/officer");
  }

  if (user.role === "administrator") {
    redirect("/dashboard/admin");
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm text-zinc-500">Welcome back.</p>

          <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
            {user.name}
          </h1>

          <p className="mt-2 text-sm text-zinc-500">{user.email}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardCard
            title="My Transactions"
            description="View your payment history."
            href="/dashboard/payments/history"
          />

          <DashboardCard
            title="Pending Payments"
            description="Payments waiting for approval."
            href="/dashboard/payments/history?status=pending"
          />

          <DashboardCard
            title="Approved Payments"
            description="Your approved payment submissions."
            href="/dashboard/payments/history?status=approved"
          />

          <DashboardCard
            title="Rejected Payments"
            description="Payments that were rejected."
            href="/dashboard/payments/history?status=rejected"
          />
        </div>
      </div>
    </main>
  );
}

function DashboardCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm transition hover:border-zinc-300 hover:shadow-md"
    >
      <h2 className="font-semibold text-zinc-900">{title}</h2>

      <p className="mt-2 text-sm text-zinc-500">{description}</p>
    </a>
  );
}
