import "server-only";

export type ParsedReceipt = {
  amount: number | null;
  transferDate: string | null;
};

export function parseReceiptText(text: string): ParsedReceipt {
  return {
    amount: extractAmount(text),
    transferDate: extractTransferDate(text),
  };
}

/**
 * Extract transfer amount from OCR text.
 *
 * Example:
 *
 * Jumlah Transfer
 * ...
 * Rp 37.500
 */
function extractAmount(text: string): number | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  /*
   * Strategy 1:
   *
   * Find "Jumlah Transfer", then search for
   * the first "Rp ..." value after it.
   */
  const transferIndex = lines.findIndex((line) =>
    /jumlah\s+transfer/i.test(line),
  );

  if (transferIndex !== -1) {
    for (let i = transferIndex + 1; i < lines.length; i++) {
      const line = lines[i];

      /*
       * Stop searching if we reach another major
       * section of the receipt.
       */
      if (
        /no\.\s*transaksi/i.test(line) ||
        /metode\s+transaksi/i.test(line) ||
        /waktu\s+transaksi/i.test(line)
      ) {
        break;
      }

      const match = line.match(/Rp\s*([\d.,]+)/i);

      if (!match?.[1]) {
        continue;
      }

      const amount = parseAmount(match[1]);

      if (amount !== null) {
        return amount;
      }
    }
  }

  /*
   * Strategy 2:
   *
   * Fallback. Find every "Rp ..." value in the
   * receipt and use the first valid amount.
   */
  const amounts = [...text.matchAll(/Rp\s*([\d.,]+)/gi)];

  if (amounts.length > 0) {
    const firstAmount = amounts[0]?.[1];

    if (firstAmount) {
      const amount = parseAmount(firstAmount);

      if (amount !== null) {
        return amount;
      }
    }
  }

  return null;
}

/**
 * Convert Indonesian currency format into a number.
 *
 * Examples:
 *
 * "37.500"   -> 37500
 * "150.000"  -> 150000
 * "1.500.000" -> 1500000
 * "37,500"   -> 37500
 */
function parseAmount(value: string): number | null {
  const normalized = value.replace(/[.,]/g, "").replace(/\s/g, "");

  if (!normalized) {
    return null;
  }

  const amount = Number(normalized);

  if (!Number.isFinite(amount)) {
    return null;
  }

  if (amount <= 0) {
    return null;
  }

  return amount;
}

/**
 * Extract transaction date.
 *
 * Example:
 *
 * Waktu Transaksi
 * 11 Agu 2026, 17:28
 *
 * Result:
 *
 * 2026-08-11
 */
function extractTransferDate(text: string): string | null {
  /*
   * First try the expected receipt format.
   */
  const match = text.match(
    /Waktu\s+Transaksi\s*[\r\n]+(\d{1,2})\s+(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\s+(\d{4})/i,
  );

  if (match) {
    const day = match[1].padStart(2, "0");
    const month = getMonthNumber(match[2]);
    const year = match[3];

    if (month) {
      return `${year}-${month}-${day}`;
    }
  }

  /*
   * Fallback:
   *
   * Search for the date anywhere in the OCR text.
   */
  const fallbackMatch = text.match(
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\s+(\d{4})/i,
  );

  if (fallbackMatch) {
    const day = fallbackMatch[1].padStart(2, "0");
    const month = getMonthNumber(fallbackMatch[2]);
    const year = fallbackMatch[3];

    if (month) {
      return `${year}-${month}-${day}`;
    }
  }

  return null;
}

/**
 * Convert Indonesian/English month abbreviations
 * into two-digit month numbers.
 */
function getMonthNumber(month: string): string | null {
  const months: Record<string, string> = {
    jan: "01",
    feb: "02",
    mar: "03",
    apr: "04",
    mei: "05",
    may: "05",
    jun: "06",
    jul: "07",
    agu: "08",
    aug: "08",
    sep: "09",
    okt: "10",
    oct: "10",
    nov: "11",
    des: "12",
    dec: "12",
  };

  return months[month.toLowerCase().substring(0, 3)] ?? null;
}
