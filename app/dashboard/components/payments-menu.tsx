"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function PaymentsMenu({
  isAdministrator,
}: {
  isAdministrator: boolean;
}) {
  const pathname = usePathname();

  const isPaymentsPage =
    pathname === "/dashboard/payments" ||
    pathname.startsWith("/dashboard/payments/") ||
    pathname === "/dashboard/admin/payment-types";

  const [open, setOpen] = useState(isPaymentsPage);

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        <span>Payments</span>

        <svg
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 1.06l-4.25-4.51a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div className="space-y-1 pl-4">
          {/* Submission */}
          <Link
            href="/dashboard/payments/submission"
            className={`block rounded-lg px-4 py-2 text-sm font-medium transition ${
              pathname === "/dashboard/payments/submission"
                ? "bg-zinc-100 text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            Submission
          </Link>

          {/* Payment History */}
          <Link
            href="/dashboard/payments/history"
            className={`block rounded-lg px-4 py-2 text-sm font-medium transition ${
              pathname.startsWith("/dashboard/payments/history")
                ? "bg-zinc-100 text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            Payment History
          </Link>

          {/* Payment Types - Administrator only */}
          {isAdministrator && (
            <Link
              href="/dashboard/admin/payment-types"
              className={`block rounded-lg px-4 py-2 text-sm font-medium transition ${
                pathname === "/dashboard/admin/payment-types"
                  ? "bg-zinc-100 text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              Payment Types
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
