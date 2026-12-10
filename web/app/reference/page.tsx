import { NEEDS_APPROVAL } from "@/lib/approvals";
import { friendlyMcpError, getReference } from "@/lib/mcp";

export const dynamic = "force-dynamic";

export default async function ReferencePage() {
  let reference;
  try {
    reference = await getReference();
  } catch (cause) {
    return (
      <div className="alert-error">
        <p className="font-medium">Справочник недоступен</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Справочник</h2>
        <p className="mt-1 text-sm text-gray-600">
          Данные получены из ресурса MCP-сервера{" "}
          <code>library://reference</code>.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3 className="font-medium">Жанры</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {reference.genres.map((genre) => (
              <li
                key={genre}
                className="rounded border border-gray-300 bg-gray-50 px-2 py-1 text-sm"
              >
                {genre}
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-medium">Статусы чтения</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {reference.statuses.map((status) => (
              <li key={status.value} className="flex justify-between gap-3">
                <span>{status.label}</span>
                <code className="text-gray-500">{status.value}</code>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card">
        <h3 className="font-medium">Внешний сервис</h3>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-gray-500">Адрес</dt>
            <dd className="mt-1 break-all">
              {reference.external_service.base_url}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Путь поиска</dt>
            <dd className="mt-1">
              <code>{reference.external_service.search_path}</code>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-gray-500">Что даёт</dt>
            <dd className="mt-1">
              {reference.external_service.description}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Таймаут</dt>
            <dd className="mt-1">
              {reference.external_service.timeout_seconds} секунд
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Кэш</dt>
            <dd className="mt-1">
              {reference.external_service.cache_ttl_seconds} секунд
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Требует подтверждения</dt>
            <dd className="mt-1">{NEEDS_APPROVAL.join(", ") || "нет"}</dd>
          </div>
        </dl>
      </section>

      <section className="card text-sm text-gray-700">
        <h3 className="font-medium text-gray-900">Ограничения сервера</h3>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            Вывод инструмента: до {reference.limits.max_output_chars} символов.
          </li>
          <li>Поиск по каталогу: до {reference.limits.search_limit} записей.</li>
          <li>
            Внешний поиск: до {reference.limits.external_limit} результатов.
          </li>
        </ul>
      </section>
    </div>
  );
}
