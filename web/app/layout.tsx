import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Библиотека академии",
  description:
    "Веб-ассистент книжного каталога на Next.js и собственном MCP-сервере.",
};

const navigation = [
  { href: "/", label: "Главная" },
  { href: "/books", label: "Каталог" },
  { href: "/reference", label: "Справочник" },
  { href: "/chat", label: "Чат" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 sm:px-6">
          <header className="flex flex-col gap-4 border-b border-stone-300 py-5 sm:flex-row sm:items-end sm:justify-between">
            <Link href="/" className="group">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                Практика · MCP + Next.js
              </p>
              <h1 className="font-serif text-2xl text-stone-900 group-hover:text-amber-800 sm:text-3xl">
                Библиотека академии
              </h1>
            </Link>
            <nav aria-label="Основная навигация">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-stone-600 underline-offset-4 hover:text-amber-800 hover:underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </header>
          <main className="flex-1 py-8">{children}</main>
          <footer className="border-t border-stone-300 py-5 text-xs text-stone-500">
            Данные каталога хранятся в SQLite на MCP-сервере. Интерфейс не
            обращается к серверу напрямую из браузера.
          </footer>
        </div>
      </body>
    </html>
  );
}
