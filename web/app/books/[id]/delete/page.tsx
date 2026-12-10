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
      <div className="alert-error">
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
        <Link href={`/books/${book.id}`} className="link text-sm">
          ← К карточке книги
        </Link>
        <h2 className="mt-2 text-2xl font-bold">Подтверждение удаления</h2>
        <p className="mt-1 text-sm text-gray-600">
          Необратимая операция. Как и в чате, она выполняется только после
          явного согласия человека.
        </p>
      </div>
      <DeleteBookForm bookId={book.id} title={book.title} />
    </div>
  );
}
