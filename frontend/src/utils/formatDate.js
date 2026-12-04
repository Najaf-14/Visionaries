export default function formatDate(value, { includeTime = false, ...options } = {}) {
  if (!value) return "Date unavailable";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: includeTime ? "short" : undefined,
    ...options,
  }).format(date);
}
