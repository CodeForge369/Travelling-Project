/**
 * Currency helpers — all prices in the app are stored and displayed in
 * Nepalese Rupees (NPR).
 */
export function formatNPR(amount: number): string {
  return `NPR ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatNPRCompact(amount: number): string {
  if (amount >= 100000) {
    return `NPR ${(amount / 100000).toFixed(1)} Lakh`;
  }
  return formatNPR(amount);
}
