import { RotateCcw } from 'lucide-react';
import {
  type CycleConfig,
  DEFAULT_CONFIG,
  EXAMPLE_SEED_CODE,
  buildPetUrl,
  validateConfig,
} from '../utils/linkGenerator';

interface SettingsViewProps {
  config: CycleConfig;
  onChange: (updated: CycleConfig) => void;
}

export function SettingsView({ config, onChange }: SettingsViewProps) {
  const { errors } = validateConfig(config);
  const previewUrl = buildPetUrl(EXAMPLE_SEED_CODE, config);

  const updateField = <K extends keyof CycleConfig>(
    key: K,
    value: CycleConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171421]">
            Настройки цикла
          </h1>
          <p className="mt-1 text-sm text-[#635D72]">
            Изменения сразу применяются к веб-превью и подставляются в скачиваемый Android Studio проект.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONFIG)}
          className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#DFDBE9] bg-white px-4 text-sm font-medium text-[#5E586C] transition-colors hover:bg-[#FAF9FC] hover:text-[#171421]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Сбросить</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E6E3EE] bg-white p-6">
          <h2 className="text-base font-bold text-[#171421]">
            Таймер и поведение
          </h2>

          <div className="mt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="interval-range"
                  className="text-sm font-medium text-[#171421]"
                >
                  Интервал между ссылками
                </label>
                <span className="font-mono text-sm font-medium text-[#7321D9] tabular-nums">
                  {config.intervalSeconds} с
                </span>
              </div>
              <input
                id="interval-range"
                type="range"
                min={2}
                max={60}
                value={Math.min(60, Math.max(2, config.intervalSeconds))}
                onChange={(e) =>
                  updateField('intervalSeconds', Number(e.target.value))
                }
                className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#EAE5F3] accent-[#7321D9]"
              />
              <div className="mt-3 flex items-center gap-3">
                <label
                  htmlFor="interval-input"
                  className="text-xs text-[#6A6478]"
                >
                  Точное значение (2–300 с):
                </label>
                <input
                  id="interval-input"
                  type="number"
                  min={2}
                  max={300}
                  value={config.intervalSeconds}
                  onChange={(e) =>
                    updateField('intervalSeconds', Number(e.target.value))
                  }
                  className="h-9 w-24 rounded-lg border border-[#DFDBE9] px-3 text-sm text-[#171421] tabular-nums"
                />
              </div>
              {errors.intervalSeconds && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">
                  {errors.intervalSeconds}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="max-iterations"
                className="block text-sm font-medium text-[#171421]"
              >
                Лимит циклов (0 — без остановки)
              </label>
              <input
                id="max-iterations"
                type="number"
                min={0}
                max={10000}
                value={config.maxIterations}
                onChange={(e) =>
                  updateField('maxIterations', Number(e.target.value))
                }
                className="mt-2 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 text-sm text-[#171421] tabular-nums"
              />
              {errors.maxIterations && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">
                  {errors.maxIterations}
                </p>
              )}
            </div>

            <div className="space-y-4 border-t border-[#EFECF5] pt-4">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block text-sm font-medium text-[#171421]">
                    Показывать плавающую плашку управления
                  </span>
                  <span className="block text-xs text-[#6A6478]">
                    Кнопка «Стоп» и счётчик поверх превью экрана во время цикла.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={config.showFloatingOverlay}
                  onChange={(e) =>
                    updateField('showFloatingOverlay', e.target.checked)
                  }
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#7321D9]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block text-sm font-medium text-[#171421]">
                    Не выключать экран (Android)
                  </span>
                  <span className="block text-xs text-[#6A6478]">
                    Добавляет флаг FLAG_KEEP_SCREEN_ON во время работы таймера.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={config.keepScreenOn}
                  onChange={(e) =>
                    updateField('keepScreenOn', e.target.checked)
                  }
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#7321D9]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block text-sm font-medium text-[#171421]">
                    Открывать в браузере, если нет приложения
                  </span>
                  <span className="block text-xs text-[#6A6478]">
                    Резервный Intent ACTION_VIEW без привязки к пакету.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={config.openInBrowserFallback}
                  onChange={(e) =>
                    updateField('openInBrowserFallback', e.target.checked)
                  }
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#7321D9]"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6E3EE] bg-white p-6">
          <h2 className="text-base font-bold text-[#171421]">
            Шаблон ссылки Яндекс Маркет
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="base-url"
                className="block text-sm font-medium text-[#171421]"
              >
                Базовый URL
              </label>
              <input
                id="base-url"
                type="url"
                value={config.baseUrl}
                onChange={(e) => updateField('baseUrl', e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 font-mono text-xs text-[#171421]"
              />
              {errors.baseUrl && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.baseUrl}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="utm-campaign"
                  className="block text-sm font-medium text-[#171421]"
                >
                  utm_campaign
                </label>
                <input
                  id="utm-campaign"
                  type="text"
                  value={config.utmCampaign}
                  onChange={(e) => updateField('utmCampaign', e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 font-mono text-xs text-[#171421]"
                />
              </div>

              <div>
                <label
                  htmlFor="utm-content"
                  className="block text-sm font-medium text-[#171421]"
                >
                  utm_content
                </label>
                <input
                  id="utm-content"
                  type="text"
                  value={config.utmContent}
                  onChange={(e) => updateField('utmContent', e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 font-mono text-xs text-[#171421]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="utm-medium"
                  className="block text-sm font-medium text-[#171421]"
                >
                  utm_medium
                </label>
                <input
                  id="utm-medium"
                  type="text"
                  value={config.utmMedium}
                  onChange={(e) => updateField('utmMedium', e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 font-mono text-xs text-[#171421]"
                />
              </div>

              <div>
                <label
                  htmlFor="target-package"
                  className="block text-sm font-medium text-[#171421]"
                >
                  Пакет приложения
                </label>
                <input
                  id="target-package"
                  type="text"
                  value={config.targetPackage}
                  onChange={(e) => updateField('targetPackage', e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDBE9] px-3.5 font-mono text-xs text-[#171421]"
                />
                {errors.targetPackage && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {errors.targetPackage}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#F6F5F9] p-4">
              <p className="text-xs font-medium text-[#6A6478]">
                Пример итоговой ссылки
              </p>
              <p className="mt-1.5 break-all font-mono text-xs leading-relaxed text-[#171421]">
                {previewUrl}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
