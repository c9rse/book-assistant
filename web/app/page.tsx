import Link from "next/link";

import { checkModelConnection } from "@/lib/llm";
import { checkMcpConnection } from "@/lib/mcp";

export const dynamic = "force-dynamic";

const sections = [
  {
    href: "/books",
    title: "Каталог книг",
    text: "Список записей из ресурса library://books и карточки книг.",
  },
  {
    href: "/books/new",
    title: "Добавить книгу",
    text: "Форма на Server Action: интерфейс вызывает инструмент add_book.",
  },
  {
    href: "/reference",
    title: "Справочник",
    text: "Жанры, статусы и сведения о внешнем сервисе из ресурса.",
  },
  {
    href: "/chat",
    title: "Чат-ассистент",
    text: "Модель сама выбирает инструменты MCP и показывает каждый вызов.",
  },
];

function StatusCard({
  title,
  ok,
  message,
  hint,
}: {
  title: string;
  ok: boolean;
  message: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-stone-300 bg-white/70 p-4">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`h-2.5 w-2.5 rounded-full ${ok ? "bg-emerald-600" : "bg-red-500"}`}
        />
        <h2 className="font-medium text-stone-900">{title}</h2>
      </div>
      <p className="mt-2 text-sm text-stone-700">{message}</p>
      {!ok && <p className="mt-2 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export default async function HomePage() {
  const [mcp, model] = await Promise.all([
    checkMcpConnection(),
    checkModelConnection(),
  ]);

  return (
    <div className="space-y-8">
      <section className="max-w-3xl space-y-3">
        <h2 className="font-serif text-3xl text-stone-900 sm:text-4xl">
          Книги, ассистент и собственный MCP-сервер
        </h2>
        <p className="text-stone-700">
          Панель работает без языковой модели: она сама читает ресурсы и
          вызывает инструменты сервера. Чат добавляет к этой связке модель,
          которая выбирает инструменты и показывает каждый вызов.
        </p>
      </section>

      <section
        aria-label="Состояние подключений"
        className="grid gap-4 sm:grid-cols-2"
      >
        <StatusCard
          title="MCP-сервер"
          ok={mcp.ok}
          message={mcp.message}
          hint="Папка mcp-server: запустите python server.py и проверьте MCP_TOKEN."
        />
        <StatusCard
          title="Языковая модель"
          ok={model.ok}
          message={model.message}
          hint="По умолчанию нужна Ollama на 127.0.0.1:11434 и модель qwen3:4b-instruct."
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group rounded-xl border border-stone-300 bg-white/60 p-5 transition hover:border-amber-700 hover:bg-white"
          >
            <h3 className="font-serif text-xl text-stone-900 group-hover:text-amber-800">
              {section.title}
            </h3>
            <p className="mt-2 text-sm text-stone-600">{section.text}</p>
          </Link>
        ))}
      </section>

      {!mcp.ok && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Панель откроется, но списки и формы будут показывать сообщение об
          ошибке, пока MCP-сервер не запущен. Инструкция — в README.md.
        </p>
      )}
    </div>
  );
}
