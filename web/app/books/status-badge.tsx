import { statusClassName, statusLabel } from "@/lib/book-status";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClassName(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}
