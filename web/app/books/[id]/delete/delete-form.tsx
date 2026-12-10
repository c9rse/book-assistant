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
        <div role="alert" className="alert-error">
          {state.error}
        </div>
      ) : null}

      <p className="card text-sm">
        Будет удалена книга <strong>«{title}»</strong>. Восстановить её из
        интерфейса нельзя.
      </p>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn-danger">
          {pending ? "Удаляем…" : "Да, удалить безвозвратно"}
        </button>
        <a href={`/books/${bookId}`} className="btn-secondary">
          Отмена
        </a>
      </div>
    </form>
  );
}
