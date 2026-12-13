export function toBaseQuantity(product, quantity, unit) {
  const amount = Number(quantity);
  if (!Number.isFinite(amount) || amount <= 0) throw Object.assign(new Error('Quantity must be greater than zero'), { statusCode: 400 });
  if (unit === product.baseUnit) return amount;
  if (unit !== product.alternateUnit) throw Object.assign(new Error('Unit does not match this product'), { statusCode: 400 });
  const factor = Number(product.unitConversion);
  if (!Number.isFinite(factor) || factor <= 0) throw Object.assign(new Error('This product is missing its alternate-unit conversion factor'), { statusCode: 400 });
  const baseQuantity = amount * factor;
  if (!Number.isFinite(baseQuantity) || baseQuantity > 99_999_999_999.999) throw Object.assign(new Error('Converted stock quantity exceeds the database limit'), { statusCode: 400 });
  return baseQuantity;
}
