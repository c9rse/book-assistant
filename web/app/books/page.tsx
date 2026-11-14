import Link from "next/link";

import { friendlyMcpError, getBooks } from "@/lib/mcp";
import type { Book } from "@/types";

import { StatusBadge } from "./status-badge";

export const dynamic = "force-dynamic";

function BookCard({ book }: { book: Book }) {
  return (
    <Link
      href={`/books/${book.id}`}
      className="group flex h-full flex-col rounded-xl border border-stone-300 bg-white/70 p-4 transition hover:border-amber-700 hover:bg-white"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-serif text-lg leading-snug text-stone-900 group-hover:text-amber-800">
          {book.title}
        </h2>
        <StatusBadge status={book.status} />
      </div>
      <p className="mt-1 text-sm text-stone-600">{book.author}</p>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-stone-500">
        {book.year ? <span>{book.year}</span> : null}
        <span>{book.genre}</span>
        {book.rating !== null ? <span>Оценка: {book.rating}/5</span> : null}
      </div>
    </Link>
  );
}

export default async function BooksPage() {
  let books: Book[] = [];
  let error: string | null = null;

  try {
    books = await getBooks();
  } catch (cause) {
    error = friendlyMcpError(cause);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-stone-900">Каталог книг</h2>
          <p className="mt-1 text-sm text-stone-600">
            Данные прочитаны из ресурса <code>library://books</code>.
            {error ? null : ` Записей: ${books.length}.`}
          </p>
        </div>
        <Link
          href="/books/new"
          className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900"
        >
          Добавить книгу
        </Link>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-medium">Каталог недоступен</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : books.length === 0 ? (
        <p className="rounded-xl border border-stone-300 bg-white/70 p-6 text-stone-700">
          Каталог пока пуст. Добавьте первую книгу.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}
