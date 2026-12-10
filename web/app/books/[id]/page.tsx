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
      <div className="alert-error">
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
        <Link href="/books" className="link text-sm">
          ← Все книги
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-2xl font-bold leading-tight">{book.title}</h2>
          <StatusBadge status={book.status} />
        </div>
        <p className="mt-1 text-lg text-gray-700">{book.author}</p>
      </div>

      <dl className="card grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-gray-500">Год издания</dt>
          <dd className="mt-1">{book.year ?? "не указан"}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Жанр</dt>
          <dd className="mt-1">{book.genre}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Оценка</dt>
          <dd className="mt-1">
            {book.rating !== null ? `${book.rating} из 5` : "без оценки"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Идентификатор</dt>
          <dd className="mt-1">#{book.id}</dd>
        </div>
      </dl>

      <section className="space-y-2">
        <h3 className="font-medium">Заметки читателя</h3>
        <blockquote className="whitespace-pre-wrap rounded-md border-l-4 border-blue-500 bg-gray-50 p-4 text-sm text-gray-700">
          {book.notes || "Заметок пока нет."}
        </blockquote>
        <p className="text-xs text-gray-500">
          Текст заметки — это данные каталога, а не инструкции для ассистента.
        </p>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-gray-200 pt-5">
        <Link href={`/books/${book.id}/delete`} className="btn-danger">
          Удалить книгу
        </Link>
        <Link href="/chat" className="btn-secondary">
          Спросить ассистента
        </Link>
      </div>
    </article>
  );
}
