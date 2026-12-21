export function calculateLineTotal(unitPrice, quantity) {
  const priceNum = Number(unitPrice);
  const qtyNum = Number(quantity);
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    throw new Error('Invalid unit price');
  }
  if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
    throw new Error('Invalid quantity');
  }
  return Math.round(priceNum * qtyNum * 100) / 100;
}

export function calculateSubtotal(lines) {
  const sum = lines.reduce((acc, line) => acc + Number(line.lineTotal || 0), 0);
  return Math.round(sum * 100) / 100;
}
