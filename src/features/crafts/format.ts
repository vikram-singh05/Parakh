const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDate(value: string | Date): string {
  return dateFormatter.format(typeof value === "string" ? new Date(value) : value);
}

export function formatPlace(state: string | null, district: string | null): string {
  return [district, state].filter(Boolean).join(", ") || "Not recorded";
}
