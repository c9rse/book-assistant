import Link from "next/link";

import { REFERENCE } from "@/lib/reference";

import { BookForm } from "./book-form";

export default function NewBookPage() {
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
      <BookForm genres={REFERENCE.genres} statuses={REFERENCE.statuses} />
    </div>
  );
}
