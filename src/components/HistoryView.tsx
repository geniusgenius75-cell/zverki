import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import {
  type GeneratedLinkRecord,
  formatRuDateTime,
} from '../utils/linkGenerator';

interface HistoryViewProps {
  records: GeneratedLinkRecord[];
  onGenerateSingle: () => void;
  onClearHistory: () => void;
  onCopyUrl: (url: string, key: string) => void;
  copiedKey: string | null;
}

export function HistoryView({
  records,
  onGenerateSingle,
  onClearHistory,
  onCopyUrl,
  copiedKey,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.petCode.toLowerCase().includes(q) ||
        String(item.iteration).includes(q) ||
        item.url.toLowerCase().includes(q)
    );
  }, [records, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171421]">
            История ссылок
          </h1>
          <p className="mt-1 text-sm text-[#635D72] tabular-nums">
            Сохранено уникальных кодов: {records.length} · Повторы исключены локальной проверкой.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGenerateSingle}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#7321D9] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5B18B0]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Новая ссылка</span>
          </button>

          {records.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#DFDBE9] bg-white px-4 text-sm font-medium text-[#5E586C] transition-colors hover:bg-[#FAF9FC] hover:text-[#171421]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Очистить</span>
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="h-10 whitespace-nowrap rounded-xl bg-[#B91C1C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B]"
              >
                Подтвердить очистку
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-10 whitespace-nowrap rounded-xl border border-[#DFDBE9] bg-white px-3 text-sm font-medium text-[#5E586C]"
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      </div>

      {records.length > 0 && (
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#807A8E]"
            aria-hidden="true"
          />
          <label htmlFor="history-search" className="sr-only">
            Поиск по коду или номеру
          </label>
          <input
            id="history-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по UUID или номеру…"
            className="h-11 w-full rounded-xl border border-[#E2DEE9] bg-white pr-4 pl-10 text-sm text-[#171421] placeholder:text-[#8E889C] focus:border-[#7321D9] focus:outline-none"
          />
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E6E3EE] bg-white">
        {records.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#171421]">
              История пока пуста
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#6A6478]">
              Запустите автоматический цикл или создайте одну ссылку, чтобы увидеть список уникальных кодов.
            </p>
            <button
              type="button"
              onClick={onGenerateSingle}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDD8E9] bg-[#F6F5F9] px-4 text-sm font-semibold text-[#171421] transition-colors hover:bg-[#F2EBFC]"
            >
              <Plus className="h-4 w-4 text-[#7321D9]" aria-hidden="true" />
              <span>Сгенерировать первую ссылку</span>
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#6A6478]">
            Ничего не найдено по запросу «{query}».
          </div>
        ) : (
          <div className="divide-y divide-[#ECE9F2]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAF9FC] sm:flex-row sm:items-center sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6A6478] tabular-nums">
                    <span className="font-semibold text-[#171421]">
                      #{item.iteration}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRuDateTime(item.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.status === 'opened' ? 'Автоцикл' : 'Вручную'}</span>
                  </div>
                  <p className="mt-1 truncate font-mono text-sm font-medium text-[#7321D9]">
                    {item.petCode}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-[#6A6478]">
                    {item.url}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCopyUrl(item.url, item.id)}
                    aria-label={`Скопировать ссылку #${item.iteration}`}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2DEE9] bg-white px-3 text-xs font-medium text-[#171421] transition-colors hover:bg-[#F6F5F9]"
                  >
                    {copiedKey === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Копия</span>
                      </>
                    )}
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Открыть ссылку #${item.iteration} в новой вкладке`}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F2EBFC] px-3 text-xs font-semibold text-[#5B18B0] transition-colors hover:bg-[#E7D8FA]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Открыть</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
