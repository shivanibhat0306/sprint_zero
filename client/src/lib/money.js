// Money is always integer cents on the wire. These helpers convert for the UI.

const dollars = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// 140000 -> "$1,400.00", -8640 -> "-$86.40"
export function formatCents(cents) {
  const value = Number(cents) || 0;
  const sign = value < 0 ? '-' : '';
  return `${sign}$${dollars.format(Math.abs(value) / 100)}`;
}

// "86.40" -> 8640. Accepts "$1,400.00" too. Returns null if it isn't a number.
export function parseDollars(input) {
  const cleaned = String(input ?? '').replace(/[$,\s]/g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

// 8640 -> "86.40" (for pre-filling inputs)
export function centsToInput(cents) {
  return (Math.abs(Number(cents) || 0) / 100).toFixed(2);
}
