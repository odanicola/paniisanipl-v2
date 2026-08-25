import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./components/logout-button";
import PaymentsMenu from "./components/payments-menu";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-zinc-50">
      {/* Sidebar */}
      <aside className="hidden w-64 border-r border-zinc-200 bg-white md:block">
        <div className="border-b border-zinc-200 px-6 py-5">
          <Link href="/dashboard" className="text-xl font-bold text-zinc-900">
            Paniisan IPL 1.0
          </Link>
        </div>

        <nav className="space-y-1 p-4">
          <Link
            href="/dashboard"
            className="block rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Dashboard
          </Link>

          <PaymentsMenu isAdministrator={user.role === "administrator"} />

          {(user.role === "officer" || user.role === "administrator") && (
            <Link
              href="/dashboard/transactions"
              className="block rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Transactions
            </Link>
          )}

          <Link
            href="/dashboard/profile"
            className="block rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Profile
          </Link>
        </nav>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b border-zinc-200 bg-white px-6">
          <div>
            <p className="text-sm font-medium text-zinc-900">{user.name}</p>

            <p className="text-xs text-zinc-500">{user.role}</p>
          </div>

          <LogoutButton />
        </header>

        {/* Page */}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
