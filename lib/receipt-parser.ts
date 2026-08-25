import "server-only";

type AmountCandidate = {
  amount: number;
  score: number;
  source: string;
};

export type ParsedReceipt = {
  amount: number | null;
  transferDate: string | null;
};

export function parseReceiptText(text: string): ParsedReceipt {
  const normalizedText = normalizeOCRText(text);

  return {
    amount: extractAmount(normalizedText),
    transferDate: extractTransferDate(normalizedText),
  };
}

/**
 * Normalize common OCR problems.
 *
 * We intentionally keep the original line structure because
 * line position is useful when parsing receipt fields.
 */
function normalizeOCRText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\u00a0/g, " ")
    .trim();
}

/**
 * Extract transfer amount from OCR text.
 *
 * Supported examples:
 *
 * Rp 37.500
 * Rp37.500
 * Rp 50,000.00
 * Rp50,000.00
 * Rp 1.500.000
 *
 * We prioritize the amount near "Jumlah Transfer"
 * before using a global fallback.
 */
function extractAmount(text: string): number | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const candidates: AmountCandidate[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const amountMatches = [...line.matchAll(/Rp\s*([0-9][0-9.,]*)/gi)];

    for (const match of amountMatches) {
      const rawAmount = match[1];

      if (!rawAmount) {
        continue;
      }

      const amount = parseAmount(rawAmount);

      if (amount === null) {
        continue;
      }

      const context = getAmountContext(lines, i);

      const score = scoreAmountCandidate(context, amount);

      candidates.push({
        amount,
        score,
        source: context,
      });
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => b.score - a.score);

  return candidates[0]?.amount ?? null;
}

function getAmountContext(lines: string[], index: number): string {
  const start = Math.max(0, index - 2);
  const end = Math.min(lines.length, index + 3);

  return lines.slice(start, end).join(" ").toLowerCase();
}

function scoreAmountCandidate(context: string, amount: number): number {
  let score = 0;

  /*
   * Strong indicators
   */
  if (/jumlah\s+transfer/i.test(context)) {
    score += 100;
  }

  if (/nominal\s+transfer/i.test(context)) {
    score += 100;
  }

  if (/total\s+transfer/i.test(context)) {
    score += 100;
  }

  /*
   * Common bank wording
   */
  if (/\btransfer\b/i.test(context)) {
    score += 50;
  }

  if (/\bnominal\b/i.test(context)) {
    score += 40;
  }

  if (/\bamount\b/i.test(context)) {
    score += 40;
  }

  /*
   * Positive transaction-related wording
   */
  if (/berhasil/i.test(context)) {
    score += 10;
  }

  if (/transaksi/i.test(context)) {
    score += 10;
  }

  /*
   * Negative indicators.
   *
   * These amounts are usually NOT the transfer amount.
   */
  if (/saldo\s+awal/i.test(context)) {
    score -= 80;
  }

  if (/saldo\s+akhir/i.test(context)) {
    score -= 80;
  }

  if (/saldo/i.test(context)) {
    score -= 40;
  }

  if (/biaya\s+admin/i.test(context)) {
    score -= 100;
  }

  if (/admin\s+fee/i.test(context)) {
    score -= 100;
  }

  if (/fee/i.test(context)) {
    score -= 70;
  }

  /*
   * Extremely small amounts are more likely to be
   * admin fees than transfer amounts.
   *
   * This is only a weak signal.
   */
  if (amount < 10_000) {
    score -= 10;
  }

  return score;
}

/**
 * Extract a currency amount from a single line.
 */
function extractCurrencyAmount(line: string): number | null {
  const match = line.match(/Rp\s*([0-9][0-9.,]*)/i);

  if (!match?.[1]) {
    return null;
  }

  return parseAmount(match[1]);
}

/**
 * Detect major receipt sections.
 */
function isReceiptSectionHeader(line: string): boolean {
  return (
    /no\.?\s*transaksi/i.test(line) ||
    /metode\s+transaksi/i.test(line) ||
    /waktu\s+transaksi/i.test(line) ||
    /tanggal\s+transaksi/i.test(line) ||
    /detail\s+transaksi/i.test(line)
  );
}

/**
 * Convert currency string into a number.
 *
 * Supported:
 *
 * 37.500       -> 37500
 * 150.000      -> 150000
 * 1.500.000    -> 1500000
 * 50,000       -> 50000
 * 50,000.00    -> 50000
 * 1,500.50     -> 1500.5
 * 50000        -> 50000
 *
 * Indonesian receipts generally use:
 *
 * 1.500,50
 *
 * while some OCR output may use:
 *
 * 1,500.50
 */
function parseAmount(value: string): number | null {
  let normalized = value.trim().replace(/\s/g, "");

  if (!normalized) {
    return null;
  }

  /*
   * Remove anything that is not a number, comma, or period.
   */
  normalized = normalized.replace(/[^\d.,]/g, "");

  if (!normalized) {
    return null;
  }

  const lastDot = normalized.lastIndexOf(".");
  const lastComma = normalized.lastIndexOf(",");

  /*
   * Both separators exist.
   *
   * Example:
   *
   * 50,000.00
   * 1.500,50
   *
   * The last separator is assumed to be the decimal separator.
   */
  if (lastDot !== -1 && lastComma !== -1) {
    const decimalSeparator = lastDot > lastComma ? "." : ",";

    const thousandsSeparator = decimalSeparator === "." ? "," : ".";

    normalized = normalized.replace(
      new RegExp(`\\${thousandsSeparator}`, "g"),
      "",
    );

    normalized = normalized.replace(decimalSeparator, ".");

    const amount = Number(normalized);

    return isValidAmount(amount) ? amount : null;
  }

  /*
   * Only one separator exists.
   */
  if (lastDot !== -1 || lastComma !== -1) {
    const separator = lastDot !== -1 ? "." : ",";
    const separatorIndex = normalized.lastIndexOf(separator);

    const digitsAfterSeparator = normalized.length - separatorIndex - 1;

    /*
     * If there are exactly two digits after the separator,
     * treat it as decimal.
     *
     * Example:
     *
     * 50000.00 -> 50000
     * 1500.50  -> 1500.5
     */
    if (digitsAfterSeparator === 2) {
      const integerPart = normalized.slice(0, separatorIndex);
      const decimalPart = normalized.slice(separatorIndex + 1);

      /*
       * If there is another separator before this one,
       * remove it as thousands separator.
       */
      const cleanIntegerPart = integerPart.replace(/[.,]/g, "");

      const amount = Number(`${cleanIntegerPart}.${decimalPart}`);

      return isValidAmount(amount) ? amount : null;
    }

    /*
     * Otherwise treat the separator as thousands separator.
     *
     * 37.500 -> 37500
     * 50,000 -> 50000
     * 1.500.000 -> 1500000
     */
    normalized = normalized.replace(/[.,]/g, "");

    const amount = Number(normalized);

    return isValidAmount(amount) ? amount : null;
  }

  /*
   * Plain number.
   */
  const amount = Number(normalized);

  return isValidAmount(amount) ? amount : null;
}

/**
 * Basic sanity validation.
 */
function isValidAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0;
}

/**
 * Extract transaction date.
 *
 * Supported:
 *
 * 11 Agu 2026
 * 10 Aug 2026
 * 10 August 2026
 * 06/08/2026
 * 06-08-2026
 * 06.08.2026
 */
function extractTransferDate(text: string): string | null {
  /*
   * Strategy 1:
   *
   * Look around "Waktu Transaksi" or "Tanggal Transaksi".
   */
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const dateLabelIndex = lines.findIndex((line) =>
    /(waktu|tanggal)\s+transaksi/i.test(line),
  );

  if (dateLabelIndex !== -1) {
    /*
     * Search the next few lines.
     */
    for (
      let i = dateLabelIndex;
      i <= Math.min(dateLabelIndex + 3, lines.length - 1);
      i++
    ) {
      const date = parseDateFromText(lines[i]);

      if (date) {
        return date;
      }
    }
  }

  /*
   * Strategy 2:
   *
   * Search the entire OCR text.
   */
  return parseDateFromText(text);
}

/**
 * Parse any supported date format from a string.
 */
function parseDateFromText(text: string): string | null {
  /*
   * Numeric date:
   *
   * 06/08/2026
   * 06-08-2026
   * 06.08.2026
   */
  const numericMatch = text.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/);

  if (numericMatch) {
    const day = Number(numericMatch[1]);
    const month = Number(numericMatch[2]);
    const year = Number(numericMatch[3]);

    if (isValidDateParts(year, month, day)) {
      return formatDate(year, month, day);
    }
  }

  /*
   * Indonesian / English month names.
   *
   * Examples:
   *
   * 10 Agu 2026
   * 10 August 2026
   * 11 Des 2026
   */
  const textMonthMatch = text.match(
    /\b(\d{1,2})\s+(Jan(?:uari|uary)?|Feb(?:ruari|ruary)?|Mar(?:et|ch)?|Apr(?:il)?|Mei|May|Jun(?:i|e)?|Jul(?:i|y)?|Agu(?:stus|ust)?|Aug(?:ust)?|Sep(?:tember)?|Okt(?:ober)?|Oct(?:ober)?|Nov(?:ember)?|Des(?:ember)?|Dec(?:ember)?)\s+(\d{4})\b/i,
  );

  if (textMonthMatch) {
    const day = Number(textMonthMatch[1]);
    const month = getMonthNumber(textMonthMatch[2]);
    const year = Number(textMonthMatch[3]);

    if (month && isValidDateParts(year, Number(month), day)) {
      return formatDate(year, Number(month), day);
    }
  }

  return null;
}

/**
 * Validate date components without allowing JavaScript
 * Date to silently normalize invalid dates.
 */
function isValidDateParts(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12) {
    return false;
  }

  if (day < 1 || day > 31) {
    return false;
  }

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/**
 * Format date as YYYY-MM-DD.
 */
function formatDate(year: number, month: number, day: number): string {
  return [
    year.toString().padStart(4, "0"),
    month.toString().padStart(2, "0"),
    day.toString().padStart(2, "0"),
  ].join("-");
}

/**
 * Convert Indonesian / English month names
 * into month numbers.
 */
function getMonthNumber(month: string): string | null {
  const normalized = month.toLowerCase().trim();

  const months: Record<string, string> = {
    jan: "01",
    januari: "01",
    january: "01",

    feb: "02",
    februari: "02",
    february: "02",

    mar: "03",
    maret: "03",
    march: "03",

    apr: "04",
    april: "04",

    mei: "05",
    may: "05",

    jun: "06",
    juni: "06",
    june: "06",

    jul: "07",
    juli: "07",
    july: "07",

    agu: "08",
    agustus: "08",
    august: "08",
    aug: "08",

    sep: "09",
    september: "09",

    okt: "10",
    oktober: "10",
    oct: "10",
    october: "10",

    nov: "11",
    november: "11",

    des: "12",
    desember: "12",
    dec: "12",
    december: "12",
  };

  return months[normalized] ?? null;
}
