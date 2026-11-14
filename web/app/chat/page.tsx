import Link from "next/link";

import { friendlyMcpError, getPrompts } from "@/lib/mcp";
import type { PromptInfo } from "@/types";

import Chat from "./chat";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  let prompts: PromptInfo[] = [];
  let connectionError: string | null = null;

  try {
    prompts = await getPrompts();
  } catch (error) {
    connectionError = friendlyMcpError(error);
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="max-w-3xl space-y-2">
        <h2 className="font-serif text-3xl text-stone-900">Чат-ассистент</h2>
        <p className="text-sm text-stone-700">
          Модель получает те же инструменты MCP, что и панель. Каждый вызов
          виден в ленте: имя инструмента, аргументы и ответ сервера. Запросы
          к MCP идут только с сервера Next.js —{" "}
          <Link href="/reference" className="underline underline-offset-4">
            токен в браузер не попадает
          </Link>
          .
        </p>
        <p className="text-xs text-stone-500">
          Модель: {process.env.LLM_MODEL ?? "qwen3:4b-instruct"}. Если ответ
          пустой или инструмент не вызван, проверьте, что Ollama запущена.
        </p>
      </header>

      {connectionError && (
        <p
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {connectionError} Промпты MCP временно недоступны, но поле ввода
          остаётся рабочим.
        </p>
      )}

      <Chat prompts={prompts} />
    </div>
  );
}
