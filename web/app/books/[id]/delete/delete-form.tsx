"use client";

import { useActionState } from "react";

import type { ActionResult } from "@/types";

import { deleteBookAction } from "../../actions";

export function DeleteBookForm({
  bookId,
  title,
}: {
  bookId: number;
  title: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    deleteBookAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="book_id" value={bookId} />
      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          {state.error}
        </div>
      ) : null}
      <p className="rounded-lg border border-red-300 bg-white/70 p-4 text-sm text-stone-800">
        Будет удалена книга <strong>«{title}»</strong>. Восстановить её из
        интерфейса нельзя.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Удаляем…" : "Да, удалить безвозвратно"}
        </button>
        <a
          href={`/books/${bookId}`}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:bg-white"
        >
          Отмена
        </a>
      </div>
    </form>
  );
}
