/**
 * Format a number as PKR currency.
 * @param {number} amount
 * @param {boolean} compact - Use compact notation (e.g. "PKR 1.2M")
 * @returns {string}
 */
export function formatPrice(amount, compact = false) {
  if (amount == null || isNaN(amount)) return 'PKR —';

  if (compact) {
    if (amount >= 1_000_000) {
      return `PKR ${(amount / 1_000_000).toFixed(1)}M`;
    }
    if (amount >= 1_000) {
      return `PKR ${(amount / 1_000).toFixed(1)}K`;
    }
  }

  return `PKR ${Number(amount).toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

/**
 * Format price per unit: "PKR 1,500 / unit"
 */
export function formatUnitPrice(amount) {
  return `${formatPrice(amount)} / unit`;
}

/**
 * Format total: qty × price
 */
export function calculateTotal(quantity, unitPrice) {
  return quantity * unitPrice;
}
