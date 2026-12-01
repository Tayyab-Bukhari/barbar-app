/** Money is stored as an integer number of paisa. Never use floating-point rupees. */
export type Paisa = number & { readonly __brand: 'Paisa' };

export function paisa(value: number): Paisa {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`Paisa must be a non-negative integer, got ${value}`);
  }
  return value as Paisa;
}

export const fromRupees = (rupees: number): Paisa => paisa(Math.round(rupees * 100));

export const sum = (amounts: readonly Paisa[]): Paisa =>
  paisa(amounts.reduce<number>((total, amount) => total + amount, 0));

/** `percent` is 0–100. Rounds half up to the nearest paisa. */
export function percentOf(amount: Paisa, percent: number): Paisa {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError(`Percent must be between 0 and 100, got ${percent}`);
  }
  return paisa(Math.round((amount * percent) / 100));
}

/** Pakistani rupees: Rs 14,600. Paisa are shown only when non-zero. */
export function formatPKR(amount: Paisa): string {
  const grouped = Math.floor(amount / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = amount % 100;
  return fraction ? `Rs ${grouped}.${String(fraction).padStart(2, '0')}` : `Rs ${grouped}`;
}
