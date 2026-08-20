"use client";

import { FormEvent, useEffect, useState } from "react";

type PaymentType = {
  id: string;
  name: string;
};

export default function PaymentTypesPage() {
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  async function loadPaymentTypes() {
    try {
      setError("");

      const response = await fetch("/api/payment-types");

      if (!response.ok) {
        throw new Error("Unable to load payment types.");
      }

      const data = await response.json();

      setPaymentTypes(data.paymentTypes);
    } catch (error) {
      console.error(error);
      setError("Unable to load payment types.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPaymentTypes();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Payment type name is required.");
      return;
    }

    try {
      setAdding(true);
      setError("");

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
        throw new Error(data.error || "Unable to create payment type.");
      }

      setPaymentTypes((current) => [...current, data.paymentType]);
      setName("");
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to create payment type.",
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <h1>Payment Types</h1>

      <p>Manage available payment types.</p>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Payment type name"
          disabled={adding}
        />

        <button type="submit" disabled={adding}>
          {adding ? "Adding..." : "Add"}
        </button>
      </form>

      {error && <p>{error}</p>}

      <h2>Existing Payment Types</h2>

      {loading && <p>Loading...</p>}

      {!loading && paymentTypes.length === 0 && <p>No payment types found.</p>}

      {!loading && paymentTypes.length > 0 && (
        <ul>
          {paymentTypes.map((paymentType) => (
            <li key={paymentType.id}>{paymentType.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
