"use client";

import { useActionState } from "react";

import type { ActionResult, ReferenceStatus } from "@/types";

import { createBookAction } from "../actions";

const inputClassName =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-200";

export function BookForm({
  genres,
  statuses,
}: {
  genres: string[];
  statuses: ReferenceStatus[];
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    createBookAction,
    {},
  );

  return (
    <form action={formAction} className="max-w-2xl space-y-5">
      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="title" className="text-sm font-medium">
          Название <span className="text-red-700">*</span>
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={300}
          className={inputClassName}
          placeholder="Например, «Пикник на обочине»"
        />
      </div>

      <div>
        <label htmlFor="author" className="text-sm font-medium">
          Автор <span className="text-red-700">*</span>
        </label>
        <input
          id="author"
          name="author"
          required
          maxLength={200}
          className={inputClassName}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="genre" className="text-sm font-medium">
            Жанр
          </label>
          <select id="genre" name="genre" className={inputClassName}>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="text-sm font-medium">
            Статус
          </label>
          <select
            id="status"
            name="status"
            defaultValue="want_to_read"
            className={inputClassName}
          >
            {statuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="year" className="text-sm font-medium">
            Год издания
          </label>
          <input
            id="year"
            name="year"
            type="number"
            min={0}
            max={2100}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="rating" className="text-sm font-medium">
            Оценка, 0–5
          </label>
          <input
            id="rating"
            name="rating"
            type="number"
            min={0}
            max={5}
            step={0.5}
            className={inputClassName}
          />
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="text-sm font-medium">
          Заметки
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          maxLength={2000}
          className={inputClassName}
          placeholder="Почему книга в каталоге, что о ней известно"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-amber-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Добавляем…" : "Добавить книгу"}
      </button>
    </form>
  );
}
