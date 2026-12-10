"""Приёмочный клиент MCP-сервера.

Проверяет авторизацию, инструменты, ресурсы, шаблон ресурса и промпты.
Запускается при работающем сервере:

    .\\.venv\\Scripts\\python.exe check.py
"""

from __future__ import annotations

import asyncio
import os
import sys

import httpx2
from dotenv import load_dotenv
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

load_dotenv()

URL = os.environ.get("MCP_URL", "http://127.0.0.1:8000/mcp")
TOKEN = os.environ.get("MCP_TOKEN", "").strip()

PASSED = 0
FAILED = 0


def ok(message: str) -> None:
    global PASSED
    PASSED += 1
    print(f"[OK] {message}")


def fail(message: str) -> None:
    global FAILED
    FAILED += 1
    print(f"[FAIL] {message}")


def text_of(result: object) -> str:
    items = getattr(result, "contents", None) or getattr(result, "content", None) or []
    parts = []
    for item in items:
        text = getattr(item, "text", None)
        if text:
            parts.append(text)
    return "\n".join(parts)


async def check_unauthorized() -> None:
    async with httpx2.AsyncClient(timeout=10) as client:
        response = await client.post(
            URL,
            json={
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": "2025-11-25",
                    "capabilities": {},
                    "clientInfo": {"name": "check", "version": "1.0"},
                },
            },
            headers={"Accept": "application/json, text/event-stream"},
        )
    if response.status_code == 401:
        ok("запрос без токена получает 401")
    else:
        fail(f"без токена ожидался 401, получен {response.status_code}")


async def check_authorized() -> None:
    headers = {"Authorization": f"Bearer {TOKEN}"}
    async with httpx2.AsyncClient(headers=headers, timeout=30) as http_client:
        async with streamable_http_client(URL, http_client=http_client) as (
            read_stream,
            write_stream,
        ):
            async with ClientSession(read_stream, write_stream) as session:
                info = await session.initialize()
                ok(
                    f"подключение к {info.server_info.name} "
                    f"{info.server_info.version}"
                )

                tools = await session.list_tools()
                names = sorted(tool.name for tool in tools.tools)
                if 6 <= len(names) <= 9:
                    ok(f"инструментов {len(names)}: {', '.join(names)}")
                else:
                    fail(f"ожидалось 6–9 инструментов, получено {len(names)}")

                destructive = [
                    tool.name
                    for tool in tools.tools
                    if tool.annotations and tool.annotations.destructive_hint
                ]
                if destructive:
                    ok(f"необратимые инструменты помечены: {', '.join(destructive)}")
                else:
                    fail("нет инструмента с destructiveHint")

                search = await session.call_tool(
                    "search_books", {"query": "Дюна", "limit": 5}
                )
                search_text = text_of(search)
                if "Дюна" in search_text:
                    ok("search_books находит книгу в SQLite")
                else:
                    fail(f"search_books не нашёл «Дюну»: {search_text}")

                empty = await session.call_tool(
                    "search_books", {"query": "нет такой книги 12345"}
                )
                if text_of(empty) == "Книги не найдены.":
                    ok("пустой поиск возвращает текст «Книги не найдены.»")
                else:
                    fail(f"пустой поиск вернул неожиданный результат: {text_of(empty)}")

                by_status = await session.call_tool(
                    "search_books", {"status": "reading"}
                )
                by_status_text = text_of(by_status)
                if (
                    not by_status.is_error
                    and "Дюна" in by_status_text
                    and "статус: читаю" in by_status_text
                ):
                    ok("search_books фильтрует каталог по статусу")
                else:
                    fail(f"фильтр по статусу не сработал: {by_status_text}")

                by_genre = await session.call_tool(
                    "search_books", {"genre": "фантастика", "limit": 10}
                )
                by_genre_text = text_of(by_genre)
                if (
                    not by_genre.is_error
                    and "Дюна" in by_genre_text
                    and "Пикник на обочине" in by_genre_text
                ):
                    ok("search_books фильтрует каталог по жанру")
                else:
                    fail(f"фильтр по жанру не сработал: {by_genre_text}")

                listing = await session.call_tool("search_books", {"limit": 50})
                if "Мастер и Маргарита" in text_of(listing):
                    ok("search_books без запроса отдаёт весь каталог")
                else:
                    fail(f"каталог без запроса не получен: {text_of(listing)}")

                created = await session.call_tool(
                    "add_book",
                    {
                        "title": "Проверочная книга",
                        "author": "Приёмочный клиент",
                        "genre": "наука",
                        "year": 2026,
                        "status": "want_to_read",
                        "notes": "Временная запись, созданная check.py.",
                    },
                )
                created_text = text_of(created)
                if created.is_error:
                    fail(f"add_book вернул ошибку: {created_text}")
                    return
                new_id = None
                for token in created_text.replace("#", " #").split():
                    if token.startswith("#") and token[1:].isdigit():
                        new_id = int(token[1:])
                        break
                if new_id is None:
                    fail(f"add_book не вернул идентификатор книги: {created_text}")
                    return
                ok(f"add_book создал книгу #{new_id}")

                updated = await session.call_tool(
                    "update_book", {"book_id": new_id, "status": "read", "rating": 4}
                )
                if not updated.is_error and "прочитана" in text_of(updated):
                    ok("update_book меняет статус и оценку")
                else:
                    fail(f"update_book не обновил книгу: {text_of(updated)}")

                deleted = await session.call_tool("delete_book", {"book_id": new_id})
                if not deleted.is_error and "удалена" in text_of(deleted):
                    ok("delete_book удаляет книгу")
                else:
                    fail(f"delete_book не удалил книгу: {text_of(deleted)}")

                bad = await session.call_tool("get_book", {"book_id": 999999})
                if bad.is_error and "не найдена" in text_of(bad):
                    ok("get_book возвращает ToolError по-русски")
                else:
                    fail(f"get_book не вернул ожидаемую ошибку: {text_of(bad)}")

                resources = await session.list_resources()
                uris = {str(resource.uri) for resource in resources.resources}
                if {"library://books", "library://reference"} <= uris:
                    ok("ресурсы library://books и library://reference доступны")
                else:
                    fail(f"не найдены обязательные ресурсы: {uris}")

                templates = await session.list_resource_templates()
                template_uris = {
                    template.uri_template
                    for template in templates.resource_templates
                }
                if "library://books/{book_id}" in template_uris:
                    ok("шаблон ресурса library://books/{book_id} зарегистрирован")
                else:
                    fail(f"шаблон ресурса книги не найден: {template_uris}")

                books = await session.read_resource("library://books")
                if "Мастер и Маргарита" in text_of(books):
                    ok("ресурс каталога отдаёт книги")
                else:
                    fail(f"ресурс каталога пуст: {text_of(books)}")

                reference = await session.read_resource("library://reference")
                reference_text = text_of(reference)
                if "фантастика" in reference_text and "want_to_read" in reference_text:
                    ok("ресурс library://reference отдаёт справочник")
                else:
                    fail(f"справочник не прочитан: {reference_text}")

                card = await session.read_resource("library://books/1")
                if "Булгаков" in text_of(card):
                    ok("шаблон ресурса отдаёт карточку книги")
                else:
                    fail(f"карточка книги не прочитана: {text_of(card)}")

                prompts = await session.list_prompts()
                prompt_names = {prompt.name for prompt in prompts.prompts}
                if prompt_names == {"recommend_books"}:
                    ok("промпт recommend_books доступен")
                else:
                    fail(f"ожидался только recommend_books, получены: {prompt_names}")

                prompt = await session.get_prompt(
                    "recommend_books", {"genre": "фантастика", "mood": "спокойное"}
                )
                prompt_text = "\n".join(
                    message.content.text
                    for message in prompt.messages
                    if getattr(message.content, "text", None)
                )
                if "фантастика" in prompt_text:
                    ok("промпт recommend_books подставляет аргумент")
                else:
                    fail(f"промпт не содержит переданный аргумент: {prompt_text}")

                external = await session.call_tool(
                    "search_openlibrary",
                    {"query": "Мастер и Маргарита", "limit": 1},
                )
                if external.is_error:
                    fail(f"внешний поиск вернул ошибку: {text_of(external)}")
                elif "Мастер и Маргарита" in text_of(external):
                    ok("search_openlibrary получает данные внешнего сервиса")
                else:
                    fail(f"внешний поиск вернул неожиданный результат: {text_of(external)}")


async def main() -> int:
    if not TOKEN:
        print("Не задан MCP_TOKEN (см. .env.example).")
        return 2
    print(f"Проверяю {URL}")
    await check_unauthorized()
    await check_authorized()
    print(f"\nИтого: успешно {PASSED}, ошибок {FAILED}")
    return 0 if FAILED == 0 else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
