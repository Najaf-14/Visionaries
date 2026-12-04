export default function formatCurrency(amount, currency) {
  if (
    amount === null ||
    amount === undefined ||
    amount === "" ||
    typeof currency !== "string" ||
    !currency.trim()
  ) {
    return "—";
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) return "—";

  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: currency.trim().toUpperCase(),
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return `${numericAmount.toLocaleString()} ${currency.trim()}`;
  }
}
