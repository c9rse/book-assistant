import Link from "next/link";

import { friendlyMcpError, getReference } from "@/lib/mcp";

import { BookForm } from "./book-form";

export const dynamic = "force-dynamic";

export default async function NewBookPage() {
  let reference;
  try {
    reference = await getReference();
  } catch (cause) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
        <p className="font-medium">Форма недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/books"
          className="text-sm text-stone-600 underline-offset-4 hover:text-amber-800 hover:underline"
        >
          ← Все книги
        </Link>
        <h2 className="mt-2 font-serif text-3xl text-stone-900">
          Новая книга
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Форма отправляет Server Action, а тот вызывает инструмент{" "}
          <code>add_book</code> на MCP-сервере.
        </p>
      </div>
      <BookForm genres={reference.genres} statuses={reference.statuses} />
    </div>
  );
}
