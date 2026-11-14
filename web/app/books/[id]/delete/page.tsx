import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getBookById } from "@/lib/mcp";

import { DeleteBookForm } from "./delete-form";

export const dynamic = "force-dynamic";

export default async function DeleteBookPage({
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
        <p className="font-medium">Страница недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  if (!book) {
    notFound();
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <Link
          href={`/books/${book.id}`}
          className="text-sm text-stone-600 underline-offset-4 hover:text-amber-800 hover:underline"
        >
          ← К карточке книги
        </Link>
        <h2 className="mt-2 font-serif text-3xl text-stone-900">
          Подтверждение удаления
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Необратимая операция. Как и в чате, она выполняется только после
          явного согласия человека.
        </p>
      </div>
      <DeleteBookForm bookId={book.id} title={book.title} />
    </div>
  );
}
