"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type DynamicToolUIPart,
  type UIMessage,
} from "ai";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { NEEDS_APPROVAL } from "@/lib/approvals";
import type { PromptInfo } from "@/types";

const transport = new DefaultChatTransport({ api: "/api/chat" });

const TOOL_LABELS: Record<string, string> = {
  search_books: "Поиск в каталоге",
  get_book: "Карточка книги",
  add_book: "Добавление книги",
  update_book: "Изменение книги",
  delete_book: "Удаление книги",
  search_openlibrary: "Поиск в Open Library",
  import_openlibrary_book: "Импорт из Open Library",
};

function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name;
}

function formatJson(value: unknown): string {
  if (value === undefined) {
    return "";
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * MCP возвращает содержимое в поле content, ресурсы — в contents.
 * Показываем текст без изменений, чтобы отказ ToolError был виден дословно.
 */
function toolOutputText(output: unknown): string {
  if (typeof output === "string") {
    return output;
  }
  if (output && typeof output === "object") {
    const record = output as Record<string, unknown>;
    for (const key of ["content", "contents"]) {
      const value = record[key];
      if (Array.isArray(value)) {
        const text = value
          .map((item) =>
            item && typeof item === "object" && "text" in item
              ? String((item as { text: unknown }).text)
              : "",
          )
          .filter(Boolean)
          .join("\n");
        if (text) {
          return text;
        }
      }
    }
  }
  return formatJson(output);
}

function toolOutputIsError(output: unknown): boolean {
  return Boolean(
    output &&
      typeof output === "object" &&
      "isError" in output &&
      (output as { isError?: unknown }).isError === true,
  );
}

function StatusBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
      {children}
    </span>
  );
}

function ApprovalState({
  part,
  onApprove,
  onDeny,
  disabled,
}: {
  part: DynamicToolUIPart;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
  disabled: boolean;
}) {
  if (part.state === "approval-requested") {
    if (part.approval.isAutomatic) {
      return (
        <p className="text-sm text-amber-800">
          Автоматическая проверка подтверждения…
        </p>
      );
    }
    return (
      <div className="mt-3 space-y-3 rounded-lg border border-red-300 bg-red-50 p-3">
        <p className="text-sm font-medium text-red-900">
          Удаление книги необратимо. Подтвердите операцию.
        </p>
        {part.approval.requestReason && (
          <p className="text-xs text-red-800">
            {part.approval.requestReason}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onApprove(part.approval.id)}
            className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Подтвердить удаление
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDeny(part.approval.id)}
            className="rounded-md border border-stone-400 bg-white px-3 py-1.5 text-sm text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Отказаться
          </button>
        </div>
      </div>
    );
  }

  if (part.state === "approval-responded") {
    return (
      <p
        className={`mt-2 text-sm ${part.approval.approved ? "text-emerald-800" : "text-red-800"}`}
      >
        {part.approval.approved
          ? "Человек подтвердил операцию."
          : "Человек отказался. Операция не выполнена."}
      </p>
    );
  }

  if (part.state === "output-denied") {
    return (
      <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-900">
        Человек отказался. Операция не выполнена.
      </p>
    );
  }

  return null;
}

function ToolCallCard({
  part,
  onApprove,
  onDeny,
  disabled,
}: {
  part: DynamicToolUIPart;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
  disabled: boolean;
}) {
  const label = toolLabel(part.toolName);
  const dangerous = NEEDS_APPROVAL.includes(
    part.toolName as (typeof NEEDS_APPROVAL)[number],
  );
  const input = formatJson(part.input);
  const output =
    part.state === "output-available" ? toolOutputText(part.output) : "";
  const outputIsError =
    part.state === "output-available" && toolOutputIsError(part.output);

  return (
    <div
      className={`mt-3 rounded-lg border p-3 ${
        dangerous || outputIsError
          ? "border-red-300 bg-red-50/60"
          : "border-stone-300 bg-stone-50/80"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden className="text-sm">
          ⚙
        </span>
        <span className="text-sm font-medium text-stone-900">{label}</span>
        <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-stone-500">
          {part.toolName}
        </code>
        <StatusBadge>
          {part.state === "input-streaming" && "Аргументы"}
          {part.state === "input-available" && "Выполняется"}
          {part.state === "approval-requested" && "Нужно подтверждение"}
          {part.state === "approval-responded" &&
            (part.approval.approved ? "Одобрено" : "Отклонено")}
          {part.state === "output-available" &&
            (outputIsError ? "Отказ инструмента" : "Готово")}
          {part.state === "output-error" && "Ошибка"}
          {part.state === "output-denied" && "Отказ человека"}
        </StatusBadge>
      </div>

      {input && (
        <div className="mt-2">
          <p className="text-[11px] uppercase tracking-wide text-stone-500">
            Аргументы
          </p>
          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-white/80 p-2 text-xs text-stone-800">
            {input}
          </pre>
        </div>
      )}

      <ApprovalState
        part={part}
        onApprove={onApprove}
        onDeny={onDeny}
        disabled={disabled}
      />

      {part.state === "input-streaming" && (
        <p className="mt-2 text-sm text-stone-500">
          Модель формирует аргументы вызова…
        </p>
      )}
      {part.state === "input-available" && (
        <p className="mt-2 text-sm text-stone-500">
          Инструмент выполняется на MCP-сервере…
        </p>
      )}

      {output && (
        <div className="mt-2">
          <p
            className={`text-[11px] uppercase tracking-wide ${outputIsError ? "text-red-700" : "text-stone-500"}`}
          >
            {outputIsError ? "Отказ инструмента" : "Результат"}
          </p>
          <pre
            className={`mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded p-2 text-xs ${
              outputIsError
                ? "border border-red-200 bg-red-100 text-red-900"
                : "bg-white/80 text-stone-800"
            }`}
          >
            {output}
          </pre>
        </div>
      )}

      {part.state === "output-error" && (
        <p className="mt-2 whitespace-pre-wrap text-sm text-red-800">
          {part.errorText}
        </p>
      )}
    </div>
  );
}

function PromptPanel({
  prompts,
  disabled,
  onSendPrompt,
}: {
  prompts: PromptInfo[];
  disabled: boolean;
  onSendPrompt: (prompt: PromptInfo, args: Record<string, string>) => void;
}) {
  const [openName, setOpenName] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  if (prompts.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-stone-300 bg-white/60 p-3">
      <p className="text-xs uppercase tracking-wide text-stone-500">
        Серверные промпты MCP
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {prompts.map((prompt) => {
          const hasArguments = prompt.arguments.length > 0;
          return (
            <button
              key={prompt.name}
              type="button"
              disabled={disabled}
              title={prompt.description}
              onClick={() => {
                if (!hasArguments) {
                  onSendPrompt(prompt, {});
                  return;
                }
                setOpenName(openName === prompt.name ? null : prompt.name);
                setValues(
                  Object.fromEntries(
                    prompt.arguments.map((argument) => [argument.name, ""]),
                  ),
                );
              }}
              className="rounded-full border border-stone-400 bg-white px-3 py-1 text-xs text-stone-800 hover:border-amber-700 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt.title ?? prompt.name}
            </button>
          );
        })}
      </div>

      {openName &&
        (() => {
          const prompt = prompts.find((item) => item.name === openName);
          if (!prompt) {
            return null;
          }
          return (
            <form
              className="mt-3 space-y-2 rounded-md bg-stone-100 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                onSendPrompt(prompt, values);
                setOpenName(null);
              }}
            >
              {prompt.arguments.map((argument) => (
                <label key={argument.name} className="block text-xs">
                  <span className="text-stone-700">
                    {argument.description ?? argument.name}
                    {argument.required ? " *" : ""}
                  </span>
                  <input
                    type="text"
                    value={values[argument.name] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [argument.name]: event.target.value,
                      }))
                    }
                    required={argument.required}
                    placeholder="Любой"
                    className="mt-1 w-full rounded border border-stone-400 bg-white px-2 py-1 text-sm"
                  />
                </label>
              ))}
              <button
                type="submit"
                disabled={disabled}
                className="rounded-md bg-stone-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Собрать промпт и отправить
              </button>
            </form>
          );
        })()}
    </div>
  );
}

export default function Chat({ prompts }: { prompts: PromptInfo[] }) {
  const {
    messages,
    sendMessage,
    status,
    error,
    stop,
    addToolApprovalResponse,
    clearError,
  } = useChat<UIMessage>({
    transport,
    sendAutomaticallyWhen:
      lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const [input, setInput] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);
  const [promptBusy, setPromptBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const busy = status === "submitted" || status === "streaming";
  const inputDisabled = busy;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || inputDisabled) {
      return;
    }
    setPromptError(null);
    if (error) {
      clearError();
    }
    await sendMessage({ text: trimmed });
  }

  async function sendPrompt(prompt: PromptInfo, args: Record<string, string>) {
    if (inputDisabled) {
      return;
    }
    setPromptBusy(true);
    setPromptError(null);
    try {
      const response = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: prompt.name, arguments: args }),
      });
      const payload = (await response.json()) as {
        text?: string;
        error?: string;
      };
      if (!response.ok || typeof payload.text !== "string") {
        throw new Error(payload.error ?? "Не удалось собрать промпт.");
      }
      if (error) {
        clearError();
      }
      await sendMessage({ text: payload.text });
    } catch (cause) {
      setPromptError(
        cause instanceof Error
          ? cause.message
          : "Не удалось собрать промпт на сервере.",
      );
    } finally {
      setPromptBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input;
    setInput("");
    void submit(text);
  }

  return (
    <div className="flex min-h-[28rem] flex-1 flex-col gap-3">
      <div
        aria-live="polite"
        className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-stone-300 bg-white/50 p-3 sm:p-4"
      >
        {messages.length === 0 && (
          <div className="mx-auto max-w-xl space-y-3 py-6 text-center">
            <p className="font-serif text-xl text-stone-900">
              Спросите о книгах или попросите изменить каталог
            </p>
            <p className="text-sm text-stone-600">
              Ассистент вызовет инструменты MCP и покажет каждый вызов:
              имя, аргументы и результат. Удаление требует вашего
              подтверждения.
            </p>
            <ul className="space-y-1 text-left text-sm text-stone-600">
              <li>«Найди книги про космос»</li>
              <li>«Добавь «Дюну» Фрэнка Герберта, жанр Фантастика»</li>
              <li>«Что сейчас читаю?»</li>
              <li>«Удали книгу с id 9» — появится запрос подтверждения</li>
            </ul>
          </div>
        )}

        {messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto max-w-[90%] rounded-xl bg-amber-900/90 px-3 py-2 text-sm text-white sm:max-w-[80%]"
                : "max-w-full"
            }
          >
            {message.role === "user" ? (
              <p className="whitespace-pre-wrap break-words">
                {message.parts
                  .map((part) => (part.type === "text" ? part.text : ""))
                  .join("")}
              </p>
            ) : (
              <div>
                {message.parts.map((part, index) => {
                  if (part.type === "text") {
                    return (
                      <p
                        key={`${message.id}-text-${index}`}
                        className="whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-800"
                      >
                        {part.text}
                      </p>
                    );
                  }
                  if (part.type === "step-start") {
                    return index > 0 ? (
                      <hr
                        key={`${message.id}-step-${index}`}
                        className="my-3 border-stone-200"
                      />
                    ) : null;
                  }
                  if (part.type === "dynamic-tool") {
                    return (
                      <ToolCallCard
                        key={`${message.id}-${part.toolCallId}`}
                        part={part}
                        disabled={inputDisabled || promptBusy}
                        onApprove={(approvalId) => {
                          void addToolApprovalResponse({
                            id: approvalId,
                            approved: true,
                          });
                        }}
                        onDeny={(approvalId) => {
                          void addToolApprovalResponse({
                            id: approvalId,
                            approved: false,
                            reason: "Человек отказался в интерфейсе чата.",
                          });
                        }}
                      />
                    );
                  }
                  if (part.type === "reasoning") {
                    return null;
                  }
                  return null;
                })}
              </div>
            )}
          </article>
        ))}

        {busy && (
          <p className="animate-pulse text-sm text-stone-500">
            Ассистент отвечает…
          </p>
        )}
        <div ref={endRef} />
      </div>

      {(error || promptError) && (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
        >
          {promptError ?? error?.message}
        </p>
      )}

      <PromptPanel
        prompts={prompts}
        disabled={inputDisabled || promptBusy}
        onSendPrompt={(prompt, args) => {
          void sendPrompt(prompt, args);
        }}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Сообщение ассистенту
        </label>
        <textarea
          id="chat-input"
          rows={2}
          value={input}
          disabled={inputDisabled}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              const text = input;
              setInput("");
              void submit(text);
            }
          }}
          placeholder={
            inputDisabled
              ? "Дождитесь окончания ответа…"
              : "Например: добавь книгу «Дюна», жанр Фантастика"
          }
          className="w-full resize-y rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm outline-none focus:border-amber-700 disabled:cursor-not-allowed disabled:bg-stone-100"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={inputDisabled || promptBusy || !input.trim()}
            className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Отправить
          </button>
          {busy && (
            <button
              type="button"
              onClick={() => void stop()}
              className="rounded-md border border-stone-400 bg-white px-3 py-2 text-sm text-stone-800 hover:bg-stone-100"
            >
              Остановить
            </button>
          )}
          <span className="text-xs text-stone-500">
            Enter — отправить, Shift+Enter — новая строка
          </span>
        </div>
      </form>
    </div>
  );
}
