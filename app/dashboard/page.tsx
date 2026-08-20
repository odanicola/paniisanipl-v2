import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen big-zinc-50">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm text-zinc-500">
            Welcome, {user.name}! You are logged in as a {user.role}.
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
            {user.name}
          </h1>

          <p className="mt-2 text-sm text-zinc-500">{user.email}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            title="My Transactions"
            description="View your payment history."
          />

          <DashboardCard
            title="Pending Payments"
            description="Payments waiting for approval."
          />

          <DashboardCard
            title="Approved Payments"
            description="Your approved payment submissions."
          />
        </div>
      </div>
    </main>
  );
}

function DashboardCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-zinc-900">{title}</h2>

      <p className="mt-2 text-sm text-zinc-500">{description}</p>
    </div>
  );
}
