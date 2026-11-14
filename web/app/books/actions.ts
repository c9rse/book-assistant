"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { callToolText } from "@/lib/mcp";
import type { ActionResult } from "@/types";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function createBookAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const title = text(formData, "title");
  const author = text(formData, "author");
  const genre = text(formData, "genre") || "роман";
  const status = text(formData, "status") || "want_to_read";
  const notes = text(formData, "notes");

  if (!title || !author) {
    return { error: "Заполните название и автора." };
  }

  const yearText = text(formData, "year");
  let year: number | undefined;
  if (yearText) {
    year = Number(yearText);
    if (!Number.isInteger(year) || year < 0 || year > 2100) {
      return { error: "Год издания должен быть целым числом от 0 до 2100." };
    }
  }

  const ratingText = text(formData, "rating");
  let rating: number | undefined;
  if (ratingText) {
    rating = Number(ratingText);
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      return { error: "Оценка должна быть числом от 0 до 5." };
    }
  }

  const result = await callToolText("add_book", {
    title,
    author,
    genre,
    status,
    ...(year === undefined ? {} : { year }),
    ...(rating === undefined ? {} : { rating }),
    ...(notes ? { notes } : {}),
  });

  if (result.isError) {
    return { error: result.text || "MCP-сервер не смог добавить книгу." };
  }

  revalidatePath("/books");
  revalidatePath("/");
  const match = result.text.match(/#(\d+)/);
  redirect(match ? `/books/${match[1]}` : "/books");
}

export async function deleteBookAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = text(formData, "book_id");
  const bookId = Number(rawId);
  if (!Number.isInteger(bookId) || bookId < 1) {
    return { error: "Некорректный идентификатор книги." };
  }

  const result = await callToolText("delete_book", { book_id: bookId });
  if (result.isError) {
    return { error: result.text || "MCP-сервер не смог удалить книгу." };
  }

  revalidatePath("/books");
  revalidatePath("/");
  redirect("/books");
}
