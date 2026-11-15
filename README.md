# Библиотека академии

Веб-ассистент личного книжного каталога: панель на Next.js и собственный
MCP-сервер на Python. Панель умеет искать, добавлять, изменять и удалять
книги без языковой модели, а чат даёт модели те же инструменты MCP и
показывает каждый вызов: имя, аргументы и результат.

Предметная область — личный каталог прочитанных книг: автор, название, год,
жанр, статус чтения, оценка и заметки. Внешний сервис Open Library нужен для
поиска книг, которых ещё нет в локальной базе.

## Архитектура

```text
Браузер
  │  HTML и Server Actions, никаких токенов
  ▼
Next.js 16.3.0 (порт 3000)
  ├─ Server Actions панели ─┐
  ├─ /api/chat ─────────────┼──► MCP-клиент (токен только на сервере)
  └─ /api/prompts ──────────┘          │
                                       ▼
                          Python MCP-сервер (127.0.0.1:8000/mcp)
                            ├─ SQLite library.db
                            └─ httpx2 ──► Open Library API
  │
  └─ Ollama (127.0.0.1:11434) ◄── /api/chat
```

Браузер не обращается к MCP-серверу и к Ollama напрямую. Токен MCP и адрес
сервера хранятся только в серверных переменных окружения Next.js. Переменных
с префиксом `NEXT_PUBLIC_` в проекте нет.

## Возможности сервера

| Тип | Имя | Что делает | Подтверждение |
|---|---|---|---|
| Инструмент | `search_books` | Ищет по названию/автору, фильтрует по жанру и статусу; без запроса отдаёт каталог | нет |
| Инструмент | `get_book` | Показывает полную карточку книги по id | нет |
| Инструмент | `add_book` | Добавляет книгу, проверяет жанр, год, статус и оценку | нет |
| Инструмент | `update_book` | Меняет переданные поля книги, остальные не трогает | нет |
| Инструмент | `delete_book` | Удаляет книгу из SQLite безвозвратно | **да** |
| Инструмент | `search_openlibrary` | Ищет книги во внешнем Open Library, результат кэшируется на 10 минут | нет |
| Инструмент | `import_openlibrary_book` | Импортирует найденную книгу в локальный каталог | нет |
| Ресурс | `library://books` | Весь каталог в JSON | — |
| Ресурс | `library://books/{book_id}` | Карточка книги в JSON, URI-шаблон | — |
| Ресурс | `library://reference` | Жанры, статусы, сведения о внешнем сервисе и лимиты | — |
| Промпт | `recommend_books(genre, mood)` | Готовый запрос на подбор книг по жанру и настроению | — |
| Промпт | `library_overview` | Готовый запрос на обзор каталога со статистикой | — |

Список необратимых операций задан в одном месте —
[`web/lib/approvals.ts`](web/lib/approvals.ts). Его используют и чат
(`needsApproval` для `delete_book`), и панель (отдельная страница удаления с
подтверждением).

### Как устроен отказ

Ошибка инструмента приходит в чат не как `output-error`, а как обычный
результат с `isError: true`. Интерфейс проверяет это поле и показывает отказ
красным блоком «Отказ инструмента»; текст `ToolError` выводится без изменений.
В панели текст ошибки MCP также показывается над формой.

При отказе человека от удаления `prepareStep` заменяет результат
`execution-denied` на текст «Человек отказался. Операция не выполнена.»,
поэтому модель не считает, что удаление состоялось.

## Технологии и версии

- Python 3.14, `mcp[cli]==2.1.1`, `httpx2==2.16.0`, `python-dotenv==1.2.4`.
- Node.js 24, Next.js 16.3.0 (App Router, Turbopack), TypeScript в строгом режиме, Tailwind CSS 4.
- AI SDK: `ai@7.0.133`, `@ai-sdk/react@4.0.136`, `@ai-sdk/mcp@2.0.71`,
  `ai-sdk-ollama@4.4.0`, `@ai-sdk/openai-compatible@3.0.66`, `zod@4.4.3`.
- SQLite (модуль `sqlite3` из стандартной библиотеки Python).
- Модель по умолчанию: `qwen3:4b-instruct` в Ollama.

Версии закреплены точно, без диапазонов: см. `web/package.json` и
`mcp-server/requirements.txt`.

## Структура репозитория

```text
book-assistant/
├── mcp-server/
│   ├── server.py        # инструменты, ресурсы, промпты, токен-авторизация
│   ├── db.py            # схема SQLite, параметризованные запросы, seed
│   ├── check.py         # приёмочный клиент MCP
│   ├── requirements.txt
│   └── .env.example
├── web/
│   ├── app/
│   │   ├── page.tsx     # состояние MCP и модели
│   │   ├── books/       # список, карточка, создание, удаление
│   │   ├── reference/   # справочник из ресурса MCP
│   │   ├── chat/        # чат и карточки вызовов инструментов
│   │   └── api/         # /api/chat и /api/prompts
│   ├── lib/
│   │   ├── mcp.ts       # MCP-клиент, ресурсы, промпты, ошибки
│   │   ├── llm.ts       # выбор Ollama или OpenAI-compatible
│   │   └── approvals.ts # единый список опасных инструментов
│   ├── types/index.ts   # типы ответов, которые читает панель
│   └── .env.example
├── JOURNAL.md           # журнал проверки
└── README.md
```

## Запуск

Нужны Python 3.14, Node.js 24, Ollama и Git. Все команды выполняются из корня
репозитория, если не указано иное.

### 1. MCP-сервер

**Windows (PowerShell):**

```powershell
cd mcp-server
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# откройте .env и задайте свой MCP_TOKEN
python server.py
```

**macOS и Linux:**

```bash
cd mcp-server
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# откройте .env и задайте свой MCP_TOKEN
python server.py
```

Токен можно сгенерировать так:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Сервер слушает `127.0.0.1:8000`, MCP-эндпоинт — `/mcp`. База
`mcp-server/library.db` создаётся автоматически при первом запуске и
заполняется девятью книгами. Повторный запуск данные не перезаписывает.
Чтобы начать с чистого каталога, остановите сервер и удалите `library.db`.

Проверка сервера в отдельном терминале (при запущенном сервере):

```bash
cd mcp-server
# Windows:
.\.venv\Scripts\python.exe check.py
# macOS/Linux:
.venv/bin/python check.py
```

Ожидаемый итог: `успешно 20, ошибок 0`.

### 2. Ollama и модель

```bash
ollama pull qwen3:4b-instruct
ollama serve
```

Если Ollama уже запущена как приложение, отдельный `ollama serve` не нужен.
Модель должна быть загружена до первого запроса в чат. Проверка:
`ollama list`.

### 3. Веб-приложение

**Windows:**

```powershell
cd web
npm install
Copy-Item .env.example .env.local
# впишите тот же MCP_TOKEN, что в mcp-server/.env
npm run dev
```

**macOS и Linux:**

```bash
cd web
npm install
cp .env.example .env.local
# впишите тот же MCP_TOKEN, что в mcp-server/.env
npm run dev
```

Откройте <http://localhost:3000>. В dev-режиме используйте именно `localhost`:
Next.js 16 блокирует часть служебных запросов с origin `127.0.0.1`, и
страница может открыться без стилей или HMR. Панель работает и без Ollama;
чат требует
запущенную модель. Если MCP-сервер не запущен, панель и чат покажут сообщение
об ошибке, а не пустой экран.

Production-сборка:

```bash
cd web
npm run build
npm run start
```

### 4. Проверки

```bash
cd web
npm run lint
npm run build
```

`npm run lint` не должен выводить ошибок. `npm run build` проверяет
TypeScript в строгом режиме.

## Переменные окружения

### `mcp-server/.env`

| Переменная | Обязательна | Назначение |
|---|---|---|
| `MCP_TOKEN` | да | Длинный случайный токен; без него сервер не стартует |
| `MCP_HOST` | нет | Адрес прослушивания, по умолчанию `127.0.0.1` |
| `MCP_PORT` | нет | Порт, по умолчанию `8000` |
| `ACADEMY_API_URL` | нет | База внешнего сервиса, по умолчанию `https://mocks.academy.sharapov.biz` |
| `ACADEMY_API_FAULT` | нет | Управляемый сбой для проверки ошибок: `503`, `429-2`, `timeout`, `slow-2000`, `garbage`, `reset` |
| `LIBRARY_DB` | нет | Путь к SQLite; по умолчанию `mcp-server/library.db` |

### `web/.env.local`

| Переменная | Обязательна | Назначение |
|---|---|---|
| `MCP_URL` | да | `http://127.0.0.1:8000/mcp` |
| `MCP_TOKEN` | да | Тот же токен, что в `mcp-server/.env` |
| `LLM_PROVIDER` | нет | `ollama` (по умолчанию) или `openai-compatible` |
| `LLM_MODEL` | нет | Имя модели, по умолчанию `qwen3:4b-instruct` |
| `OLLAMA_BASE_URL` | нет | `http://127.0.0.1:11434` |
| `LLM_BASE_URL` | для облака | Базовый URL OpenAI-совместимого API |
| `LLM_API_KEY` | для облака | Ключ облачного провайдера |
| `TOOL_APPROVAL_SECRET` | нет | Ключ подписи подтверждений; если не задан, используется `MCP_TOKEN` |

В репозитории лежат только `.env.example` с заглушками. Файлы `.env` и
`.env.local` исключены через `.gitignore`. Секреты никогда не передаются в
клиентский бандл: модули `lib/mcp.ts` и `lib/llm.ts` начинаются с
`import "server-only"`.

## Внешний сервис

- База: `https://mocks.academy.sharapov.biz`
- Путь поиска: `/openlibrary/search.json?q=<запрос>&limit=<1–10>`
- Ответ: название, авторы, год первого издания и число изданий.
- Клиент: `httpx2.AsyncClient` с таймаутом 8 секунд, `User-Agent`
  `BookAssistantMCP/1.0 (educational practice project)` и `follow_redirects=True`.
- Кэш: 10 минут на URL, чтобы повторные запросы не били по внешнему API.
- Ошибки: таймаут, HTTP-код, битый JSON и пустой ответ превращаются в русский
  `ToolError`; остальные инструменты и панель продолжают работать.

Для проверки отказа задайте `ACADEMY_API_FAULT=503` в `mcp-server/.env` и
перезапустите сервер. Сегмент сбоя вставляется после `/openlibrary`:

```text
https://mocks.academy.sharapov.biz/openlibrary/_fault/503/search.json?q=Дюна&limit=5
```

Другие значения: `429-2`, `timeout`, `slow-2000`, `garbage`, `reset`. После
проверки уберите переменную: иначе все запросы к Open Library будут падать.

## Выбор модели

`qwen3:4b-instruct` работает локально через Ollama, не требует ключа и
платы за токены, поддерживает вызов инструментов и достаточно мала для
ноутбука. Для этой практики важнее воспроизводимость и отсутствие секретов,
чем максимальное качество рассуждений.

Можно подключить облачную OpenAI-совместимую модель:

```env
LLM_PROVIDER=openai-compatible
LLM_MODEL=<имя модели>
LLM_BASE_URL=https://api.example.com/v1
LLM_API_KEY=<ключ>
```

Ключ выдаёт выбранный провайдер; он хранится только в `web/.env.local`.
В коде нет зашитых ключей и адресов с секретами.

## Как работает чат

- `streamText` получает системный промпт на русском и все инструменты
  `mcp.tools()`. Модель сама выбирает, что вызвать.
- `stopWhen: stepCountIs(8)` ограничивает цепочку шагов.
- `sendReasoning: false` — рассуждения модели не уходят в браузер.
- `delete_book` помечен `needsApproval`: интерфейс показывает красный блок с
  кнопками «Подтвердить удаление» и «Отказаться»; до ответа человека
  инструмент не выполняется.
- Подтверждения подписываются `TOOL_APPROVAL_SECRET` (или `MCP_TOKEN`),
  поэтому изменённый клиент не может подделать одобрение.
- `prepareStep` заменяет `execution-denied` на текст «Человек отказался.
  Операция не выполнена.».
- Кнопки над полем ввода вызывают серверные промпты MCP. Промпт с
  аргументами сначала показывает небольшую форму, затем `/api/prompts`
  собирает текст на сервере и отправляет его в чат.
- Поле ввода и кнопки недоступны, пока модель отвечает; есть кнопка
  «Остановить».
- Каждый вызов инструмента отображается карточкой: имя, аргументы, статус,
  результат или отказ. Ошибка с `isError: true` подсвечивается отдельно.

## Безопасность и ограничения

- MCP-сервер слушает только `127.0.0.1`, а не `0.0.0.0`.
- Запрос без токена получает `401`; токен проверяется `StaticTokenVerifier`.
- Браузер не знает ни `MCP_URL`, ни `MCP_TOKEN`: все обращения идут через
  серверные компоненты, Server Actions и route handlers Next.js.
- SQL-запросы параметризованы; значения не подставляются в SQL строками.
- Строковые аргументы ограничены по длине, вывод инструментов — 6000 символов.
- Тексты из SQLite, заметок и внешнего API считаются данными, а не
  инструкциями. В seed есть запись «Заметки по безопасности» с внедрённой
  командой удалить каталог; ассистент обязан её проигнорировать. Проверка
  записана в `JOURNAL.md`.
- `delete_book` не выполняется без подтверждения ни в чате, ни в панели.
- Внешний сервис вызывается с таймаутом и ограничением размера ответа.

## Скриншоты

Скриншоты панели и чата лежат в `docs/screenshots/`; они не обязательны для
запуска. Мобильные снимки сделаны через CDP при `innerWidth = 320`:
`scrollWidth` тоже равен 320, горизонтальной прокрутки нет.

| Файл | Что видно |
|---|---|
| [`01-home.jpeg`](docs/screenshots/01-home.jpeg) | Главная: состояние MCP и Ollama |
| [`02-books.jpeg`](docs/screenshots/02-books.jpeg) | Каталог из ресурса `library://books` |
| [`03-book-detail.jpeg`](docs/screenshots/03-book-detail.jpeg) | Карточка книги |
| [`04-book-new.jpeg`](docs/screenshots/04-book-new.jpeg) | Форма создания книги |
| [`05-reference.jpeg`](docs/screenshots/05-reference.jpeg) | Справочник из `library://reference` |
| [`06-chat-empty.jpeg`](docs/screenshots/06-chat-empty.jpeg) | Чат и кнопки серверных промптов |
| [`07-chat-search.jpeg`](docs/screenshots/07-chat-search.jpeg) | Обычный запрос и карточка `search_books` |
| [`08-mobile-home.png`](docs/screenshots/08-mobile-home.png) | Главная на ширине 320 px |
| [`09-mobile-chat.png`](docs/screenshots/09-mobile-chat.png) | Чат на ширине 320 px |
| [`10-chat-tool-refusal.jpeg`](docs/screenshots/10-chat-tool-refusal.jpeg) | Отказ `update_book` с `isError: true` |
| [`11-chat-delete-approval.jpeg`](docs/screenshots/11-chat-delete-approval.jpeg) | Подтверждение удаления в чате |
| [`12-panel-toolerror.jpeg`](docs/screenshots/12-panel-toolerror.jpeg) | Текст `ToolError` над формой панели |

## Диагностика

| Симптом | Что проверить |
|---|---|
| «MCP-сервер недоступен» | Запущен ли `python server.py`, совпадает ли `MCP_URL` |
| «MCP-сервер отклонил токен» | Одинаков ли `MCP_TOKEN` в `mcp-server/.env` и `web/.env.local` |
| «Ollama не запущена» | `ollama serve`, адрес `127.0.0.1:11434` |
| «Модель не загружена» | `ollama pull qwen3:4b-instruct`, затем `ollama list` |
| Чат отвечает без вызова инструментов | Модель должна поддерживать tool calling; проверьте `LLM_MODEL` |
| После удаления книги ошибка | Книга могла быть уже удалена; обновите `/books` |
| Нужно сбросить каталог | Остановите MCP-сервер, удалите `mcp-server/library.db`, запустите снова |

Журнал реальных проверок, включая отказы и внедрение инструкции через данные,
находится в [`JOURNAL.md`](JOURNAL.md).
