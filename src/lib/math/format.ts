/**
 * Integer-paise INR formatting utilities.
 * Pure TypeScript — ZERO floating-point money math, ZERO AI imports.
 */

export function assertIntegerPaise(paise: number, label = "amountPaise"): number {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`${label} must be a safe integer in paise, received: ${paise}`);
  }
  return paise;
}

/**
 * Formats integer paise into Indian numbering format (lakh/crore grouping).
 *
 * Examples:
 * - formatINR(12500000) -> "₹1,25,000"
 * - formatINR(10050)    -> "₹100.50"
 * - formatINR(0)        -> "₹0"
 * - formatINR(-350000)  -> "-₹3,500"
 */
export function formatINR(paise: number): string {
  assertIntegerPaise(paise, "paise");

  const isNegative = paise < 0;
  const absPaise = Math.abs(paise);

  const wholeRupees = Math.trunc(absPaise / 100);
  const remPaise = absPaise % 100;

  const groupedRupees = groupIndianDigits(String(wholeRupees));
  const formattedPaise = remPaise === 0 ? "" : `.${String(remPaise).padStart(2, "0")}`;

  return `${isNegative ? "-" : ""}₹${groupedRupees}${formattedPaise}`;
}

/**
 * Applies Indian digit grouping: last 3 digits, then groups of 2.
 * Operates strictly on strings so no floating-point math is ever performed.
 */
function groupIndianDigits(digits: string): string {
  if (digits.length <= 3) {
    return digits;
  }

  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");

  return `${groupedRest},${lastThree}`;
}
