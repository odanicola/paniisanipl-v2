"use client";

type ReceiptPreviewProps = {
  objectKey: string;
  mimeType: string;
};

export default function ReceiptPreview({
  objectKey,
  mimeType,
}: ReceiptPreviewProps) {
  const receiptUrl = `/api/receipts/${objectKey
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  if (!objectKey) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center">
        <p className="text-sm text-zinc-500">Receipt is not available.</p>
      </div>
    );
  }

  if (!mimeType.startsWith("image/")) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center">
        <p className="text-sm text-zinc-500">
          Preview is not available for this file type.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
      <div className="border-b border-zinc-200 bg-white px-4 py-3">
        <p className="text-sm font-semibold text-zinc-900">Transfer Receipt</p>
      </div>

      <div className="flex justify-center p-4">
        <img
          src={receiptUrl}
          alt="Transfer receipt"
          className="max-h-[700px] w-auto max-w-full rounded-lg object-contain shadow-sm"
        />
      </div>
    </div>
  );
}
