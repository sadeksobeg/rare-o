/** Domestic Syria: every five accessories cost $1 (6 → $2, …). */
export function accessoryShippingUsd(qty: number): number {
  const n = Math.max(0, Math.floor(qty));
  if (n <= 0) return 0;
  return Math.ceil(n / 5) * 1;
}
