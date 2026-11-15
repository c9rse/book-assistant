import type { ReferencePayload } from "@/types";

/**
 * Справочные значения панели. Держим их рядом с интерфейсом, чтобы страница
 * /reference и форма создания книги работали без обращения к MCP.
 * Список жанров и статусов должен совпадать с mcp-server/db.py.
 */
export const REFERENCE: ReferencePayload = {
  genres: [
    "роман",
    "фантастика",
    "фэнтези",
    "детектив",
    "история",
    "наука",
    "профессия",
    "поэзия",
    "приключения",
    "антиутопия",
  ],
  statuses: [
    { value: "want_to_read", label: "хочу прочитать" },
    { value: "reading", label: "читаю" },
    { value: "read", label: "прочитана" },
  ],
  external_service: {
    base_url: "https://mocks.academy.sharapov.biz",
    search_path: "/openlibrary/search.json",
    description:
      "Каталог Open Library: название, авторы, год, число изданий.",
    cache_ttl_seconds: 600,
  },
  limits: {
    max_output_chars: 6000,
    search_limit: 50,
    external_limit: 10,
  },
  approval_required: ["delete_book"],
};
