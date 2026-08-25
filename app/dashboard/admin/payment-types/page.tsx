"use client";

import { FormEvent, useEffect, useState } from "react";

type PaymentType = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export default function AdminPaymentTypesPage() {
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);

  const [name, setName] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPaymentTypes();
  }, []);

  async function loadPaymentTypes() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/payment-types");

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to load payment types.");
      }

      setPaymentTypes(data.paymentTypes ?? []);
    } catch (error) {
      console.error("Load payment types error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to load payment types.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Payment type name is required.");
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/payment-types", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to create payment type.");
      }

      setPaymentTypes((current) =>
        [...current, data.paymentType].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );

      setName("");

      setSuccess("Payment type created successfully.");
    } catch (error) {
      console.error("Create payment type error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to create payment type.",
      );
    } finally {
      setCreating(false);
    }
  }

  function handleStartEdit(paymentType: PaymentType) {
    setError("");
    setSuccess("");

    setEditingId(paymentType.id);
    setEditingName(paymentType.name);
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingName("");
    setError("");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingId) {
      return;
    }

    setError("");
    setSuccess("");

    const trimmedName = editingName.trim();

    if (!trimmedName) {
      setError("Payment type name is required.");
      return;
    }

    setUpdating(true);

    try {
      const response = await fetch(`/api/payment-types/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to update payment type.");
      }

      setPaymentTypes((current) =>
        current
          .map((paymentType) =>
            paymentType.id === editingId ? data.paymentType : paymentType,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      );

      setEditingId(null);
      setEditingName("");

      setSuccess("Payment type updated successfully.");
    } catch (error) {
      console.error("Update payment type error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to update payment type.",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-medium text-blue-600">Administrator</p>

          <h1 className="mt-1 text-3xl font-semibold text-zinc-900">
            Payment Types
          </h1>

          <p className="mt-2 text-sm text-zinc-500">
            Manage the payment categories available to residents.
          </p>
        </div>

        {/* Feedback */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
            <p className="text-sm font-medium text-green-800">{success}</p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          {/* Create / Edit */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            {editingId ? (
              <>
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-zinc-900">
                    Edit Payment Type
                  </h2>

                  <p className="mt-1 text-sm text-zinc-500">
                    Update the payment category name.
                  </p>
                </div>

                <form onSubmit={handleUpdate} className="space-y-4">
                  <div>
                    <label
                      htmlFor="editing-name"
                      className="mb-2 block text-sm font-medium text-zinc-700"
                    >
                      Name
                    </label>

                    <input
                      id="editing-name"
                      type="text"
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value)}
                      maxLength={100}
                      disabled={updating}
                      autoFocus
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-zinc-100"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={updating}
                      className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {updating ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={updating}
                      className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-zinc-900">
                    Add Payment Type
                  </h2>

                  <p className="mt-1 text-sm text-zinc-500">
                    Create a new payment category.
                  </p>
                </div>

                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label
                      htmlFor="name"
                      className="mb-2 block text-sm font-medium text-zinc-700"
                    >
                      Name
                    </label>

                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="e.g. Iuran Keamanan"
                      maxLength={100}
                      disabled={creating}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-zinc-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={creating}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Add Payment Type"}
                  </button>
                </form>
              </>
            )}
          </section>

          {/* List */}
          <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="border-b border-zinc-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-zinc-900">
                Payment Type List
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                {paymentTypes.length} payment type
                {paymentTypes.length !== 1 ? "s" : ""}
              </p>
            </div>

            {loading ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-zinc-500">
                  Loading payment types...
                </p>
              </div>
            ) : paymentTypes.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-zinc-500">No payment types found.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {paymentTypes.map((paymentType, index) => (
                  <div
                    key={paymentType.id}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-600">
                        {index + 1}
                      </div>

                      <div>
                        <p className="font-medium text-zinc-900">
                          {paymentType.name}
                        </p>

                        <p className="mt-0.5 text-xs text-zinc-400">
                          Created{" "}
                          {new Date(paymentType.createdAt).toLocaleDateString(
                            "id-ID",
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(paymentType)}
                        disabled={
                          updating ||
                          (editingId !== null && editingId !== paymentType.id)
                        }
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Edit
                      </button>

                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                        Active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
