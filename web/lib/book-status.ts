export const STATUS_LABELS: Record<string, string> = {
  want_to_read: "Хочу прочитать",
  reading: "Читаю",
  read: "Прочитана",
};

export const STATUS_OPTIONS = [
  { value: "want_to_read", label: STATUS_LABELS.want_to_read },
  { value: "reading", label: STATUS_LABELS.reading },
  { value: "read", label: STATUS_LABELS.read },
];

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function statusClassName(status: string): string {
  switch (status) {
    case "read":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "reading":
      return "bg-amber-100 text-amber-900 border-amber-300";
    default:
      return "bg-stone-100 text-stone-700 border-stone-300";
  }
}
