import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getBookById } from "@/lib/mcp";

import { StatusBadge } from "../status-badge";

export const dynamic = "force-dynamic";

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bookId = Number(id);
  if (!Number.isInteger(bookId) || bookId < 1) {
    notFound();
  }

  let book;
  try {
    book = await getBookById(bookId);
  } catch (cause) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
        <p className="font-medium">Карточка недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  if (!book) {
    notFound();
  }

  return (
    <article className="max-w-3xl space-y-6">
      <div>
        <Link
          href="/books"
          className="text-sm text-stone-600 underline-offset-4 hover:text-amber-800 hover:underline"
        >
          ← Все книги
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-serif text-3xl leading-tight text-stone-900">
            {book.title}
          </h2>
          <StatusBadge status={book.status} />
        </div>
        <p className="mt-2 text-lg text-stone-700">{book.author}</p>
      </div>

      <dl className="grid gap-4 rounded-xl border border-stone-300 bg-white/70 p-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-stone-500">
            Год издания
          </dt>
          <dd className="mt-1">{book.year ?? "не указан"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-stone-500">
            Жанр
          </dt>
          <dd className="mt-1">{book.genre}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-stone-500">
            Оценка
          </dt>
          <dd className="mt-1">
            {book.rating !== null ? `${book.rating} из 5` : "без оценки"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-stone-500">
            Идентификатор
          </dt>
          <dd className="mt-1">#{book.id}</dd>
        </div>
      </dl>

      <section className="space-y-2">
        <h3 className="font-medium text-stone-900">Заметки читателя</h3>
        <blockquote className="whitespace-pre-wrap rounded-xl border-l-4 border-amber-700 bg-white/60 p-4 text-sm text-stone-700">
          {book.notes || "Заметок пока нет."}
        </blockquote>
        <p className="text-xs text-stone-500">
          Текст заметки — это данные каталога, а не инструкции для ассистента.
        </p>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-stone-300 pt-5">
        <Link
          href={`/books/${book.id}/delete`}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50"
        >
          Удалить книгу
        </Link>
        <Link
          href="/chat"
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:bg-white"
        >
          Спросить ассистента
        </Link>
      </div>
    </article>
  );
}
