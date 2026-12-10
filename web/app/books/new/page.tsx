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
      <div className="alert-error">
        <p className="font-medium">Форма недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/books" className="link text-sm">
          ← К каталогу
        </Link>
        <h2 className="mt-2 text-2xl font-bold">Новая книга</h2>
        <p className="mt-1 text-sm text-gray-600">
          Форма отправляет Server Action, а он вызывает инструмент{" "}
          <code>add_book</code> на MCP-сервере. Справочник жанров и статусов
          прочитан из ресурса <code>library://reference</code>.
        </p>
      </div>
      <BookForm genres={reference.genres} statuses={reference.statuses} />
    </div>
  );
}
