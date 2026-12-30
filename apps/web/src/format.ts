export function formatLongDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export function formatShortDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function weekdayShort(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export function dueLabel(dueDate: string | null, today: string, planned?: boolean): string {
  if (!dueDate) return planned ? "Planned" : "";
  if (dueDate === today) return "Today";
  if (dueDate < today) return formatShortDate(dueDate);
  return formatShortDate(dueDate);
}

export function chipClass(name: string | null | undefined): string {
  if (name === "Career") return "chip chip-career";
  if (name === "Indie") return "chip chip-indie";
  if (name === "Health") return "chip chip-health";
  return "chip";
}

export function areaBarClass(name: string | null | undefined): string {
  if (name === "Career") return "progress area-career";
  if (name === "Indie") return "progress area-indie";
  if (name === "Health") return "progress area-health";
  return "progress";
}

export function habitIconClass(name: string | null | undefined): string {
  if (name === "Health") return "habit-icon health";
  if (name === "Indie") return "habit-icon indie";
  return "habit-icon";
}
