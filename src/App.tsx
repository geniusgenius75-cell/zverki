import { useCallback, useEffect, useState } from 'react';
import { Check, Code2, Download, ExternalLink, History, SlidersHorizontal } from 'lucide-react';
import {
  type CycleConfig,
  DEFAULT_CONFIG,
  type GeneratedLinkRecord,
  createNextRecord,
  formatRuTime,
  formatShortCode,
} from './utils/linkGenerator';
import { downloadAndroidStudioZip } from './utils/androidProject';
import { TopBar, type AppTab } from './components/TopBar';
import { PhonePreview } from './components/PhonePreview';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { AndroidStudioView } from './components/AndroidStudioView';

const STORAGE_CONFIG_KEY = 'zverki_config_v1';
const STORAGE_HISTORY_KEY = 'zverki_history_v1';

function loadSavedConfig(): CycleConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CycleConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      intervalSeconds: Number(parsed.intervalSeconds) || DEFAULT_CONFIG.intervalSeconds,
      maxIterations: Number.isFinite(Number(parsed.maxIterations))
        ? Number(parsed.maxIterations)
        : DEFAULT_CONFIG.maxIterations,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadSavedHistory(): GeneratedLinkRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 500);
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cycle');
  const [config, setConfig] = useState<CycleConfig>(() => loadSavedConfig());
  const [history, setHistory] = useState<GeneratedLinkRecord[]>(() =>
    loadSavedHistory()
  );
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(config.intervalSeconds);
  const [sessionCount, setSessionCount] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues.
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues.
    }
  }, [history]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const appendNextRecord = useCallback(
    (status: 'opened' | 'generated') => {
      setHistory((prev) => {
        const next = createNextRecord(prev, config, status);
        return [next, ...prev].slice(0, 500);
      });
      if (status === 'opened') {
        setSessionCount((c) => c + 1);
      }
    },
    [config]
  );

  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(Math.max(2, Math.round(config.intervalSeconds)));
      return;
    }

    const timeout = window.setTimeout(() => {
      if (secondsLeft > 1) {
        setSecondsLeft((prev) => prev - 1);
      } else {
        const nextCount = sessionCount + 1;
        appendNextRecord('opened');
        if (config.maxIterations > 0 && nextCount >= config.maxIterations) {
          setIsRunning(false);
          showNotice('Достигнут лимит цикла — работа остановлена.');
        } else {
          setSecondsLeft(Math.max(2, Math.round(config.intervalSeconds)));
        }
      }
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [
    isRunning,
    secondsLeft,
    sessionCount,
    config.intervalSeconds,
    config.maxIterations,
    appendNextRecord,
    showNotice,
  ]);

  const handleToggleCycle = () => {
    if (!isRunning) {
      setSessionCount(0);
      appendNextRecord('opened');
      setSecondsLeft(Math.max(2, Math.round(config.intervalSeconds)));
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const handleGenerateSingle = () => {
    appendNextRecord('generated');
    showNotice('Создана новая уникальная ссылка.');
  };

  const handleCopyUrl = async (url: string, key = 'default') => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      showNotice('Не удалось скопировать в буфер обмена.');
    }
  };

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    try {
      await downloadAndroidStudioZip(config);
      showNotice('Архив zverki-android-studio.zip готов.');
    } catch {
      showNotice('Ошибка при формировании архива проекта.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setSessionCount(0);
    setIsRunning(false);
    showNotice('История ссылок очищена.');
  };

  const latestRecord = history[0] ?? null;

  return (
    <div
      className="min-h-screen bg-[#F6F5F9] text-[#171421]"
      data-cycle-state={isRunning ? 'running' : 'idle'}
    >
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onDownloadZip={handleDownloadZip}
        isDownloading={isDownloading}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 md:pb-14 lg:px-8 lg:pt-12">
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex items-center gap-2 rounded-xl border border-[#DFD2F6] bg-[#F2EBFC] px-4 py-2.5 text-sm font-medium text-[#5714AD]"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {activeTab === 'cycle' && (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
            <div className="order-2 space-y-8 lg:order-1 lg:pt-4">
              <div>
                <h1 className="max-w-xl text-3xl font-bold tracking-tight text-balance text-[#171421] sm:text-5xl sm:leading-[1.12]">
                  Зверьки для Android Studio
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5E586C]">
                  Минималистичное приложение с вашим маскотом: создаёт уникальные ссылки UUID v4 для Яндекс Маркета без повторов, сохраняет историю и поставляется готовым Kotlin + Jetpack Compose проектом.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    disabled={isDownloading}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#171421] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2C273D] disabled:opacity-60 sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isDownloading
                        ? 'Собираем архив…'
                        : 'Скачать проект Android Studio'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('android')}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[#DFDBE9] bg-white px-5 text-sm font-semibold text-[#171421] transition-colors hover:bg-[#F2EBFC]/60 sm:w-auto"
                  >
                    <Code2 className="h-4 w-4 text-[#7321D9]" aria-hidden="true" />
                    <span>Открыть код проекта</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-y border-[#E6E3EE] py-5">
                <div>
                  <p className="text-2xl font-bold text-[#171421] tabular-nums">
                    {history.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A6478]">
                    уникальных ссылок
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#171421] tabular-nums">
                    {config.intervalSeconds} с
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A6478]">
                    интервал цикла
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#171421] tabular-nums">
                    API 35
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A6478]">
                    Jetpack Compose
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-sm font-bold text-[#171421]">
                    Последние ссылки
                  </h2>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="inline-flex items-center gap-1 text-[#5E586C] transition-colors hover:text-[#171421]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Параметры</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('history')}
                      className="inline-flex items-center gap-1 text-[#7321D9] transition-colors hover:text-[#5B18B0]"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Вся история</span>
                    </button>
                  </div>
                </div>

                {history.length === 0 ? (
                  <p className="rounded-2xl border border-[#E6E3EE] bg-white px-4 py-5 text-sm text-[#6A6478]">
                    Справа можно протестировать цикл вживую — каждая новая ссылка получит уникальный код UUID v4 и сохранится здесь.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-[#E6E3EE] bg-white divide-y divide-[#ECE9F2]">
                    {history.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-medium text-[#171421]">
                            #{item.iteration} · {formatShortCode(item.petCode)}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6A6478] tabular-nums">
                            {formatRuTime(item.createdAt)} ·{' '}
                            {item.status === 'opened' ? 'Автоцикл' : 'Вручную'}
                          </p>
                        </div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Открыть ссылку #${item.iteration}`}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#F2EBFC] px-2.5 text-xs font-semibold text-[#5B18B0] transition-colors hover:bg-[#E7D8FA]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Открыть</span>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[#6A6478]">
                В веб-браузере предпросмотр цикла создаёт и сохраняет ссылки без принудительных всплывающих окон. Полноценный переход по Intent настроен в готовом Android-проекте из архива ZIP.
              </p>
            </div>

            <div className="order-1 lg:order-2 lg:sticky lg:top-20">
              <PhonePreview
                config={config}
                isRunning={isRunning}
                secondsLeft={secondsLeft}
                sessionCount={sessionCount}
                latestRecord={latestRecord}
                totalUniqueCount={history.length}
                onToggleCycle={handleToggleCycle}
                onGenerateSingle={handleGenerateSingle}
                onCopyUrl={handleCopyUrl}
                copiedKey={copiedKey}
              />
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            records={history}
            onGenerateSingle={handleGenerateSingle}
            onClearHistory={handleClearHistory}
            onCopyUrl={handleCopyUrl}
            copiedKey={copiedKey}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView config={config} onChange={setConfig} />
        )}

        {activeTab === 'android' && (
          <AndroidStudioView
            config={config}
            onDownloadZip={handleDownloadZip}
            isDownloading={isDownloading}
          />
        )}
      </main>
    </div>
  );
}
