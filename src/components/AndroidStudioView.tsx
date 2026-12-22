import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText } from 'lucide-react';
import type { CycleConfig } from '../utils/linkGenerator';
import { buildAndroidProjectFiles } from '../utils/androidProject';
import { MascotAvatar } from './PhonePreview';

interface AndroidStudioViewProps {
  config: CycleConfig;
  onDownloadZip: () => void;
  isDownloading: boolean;
}

export function AndroidStudioView({
  config,
  onDownloadZip,
  isDownloading,
}: AndroidStudioViewProps) {
  const files = useMemo(() => buildAndroidProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState(
    'app/src/main/java/ru/zverki/app/MainActivity.kt'
  );
  const [copied, setCopied] = useState(false);

  const selectedFile =
    files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E3EE] bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <MascotAvatar
            sizeClass="h-16 w-16 shrink-0"
            roundedClass="rounded-2xl border border-[#E6E3EE]"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#171421] sm:text-2xl">
              Проект для Android Studio
            </h1>
            <p className="mt-1 text-sm text-[#635D72]">
              Kotlin · Jetpack Compose · Material 3 · compileSdk 35 · {files.length} файлов + иконка лемура.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isDownloading}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#7321D9] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5B18B0] disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{isDownloading ? 'Формируется ZIP…' : 'Скачать ZIP проект'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E6E3EE] bg-white p-5">
          <p className="text-xs font-medium text-[#7321D9] tabular-nums">01</p>
          <h2 className="mt-1 text-sm font-bold text-[#171421]">
            Распакуйте архив
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#635D72]">
            Поместите папку Zverki в путь без кириллицы, например C:\Projects\Zverki.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E3EE] bg-white p-5">
          <p className="text-xs font-medium text-[#7321D9] tabular-nums">02</p>
          <h2 className="mt-1 text-sm font-bold text-[#171421]">
            Откройте в Android Studio
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#635D72]">
            Выберите папку с settings.gradle.kts и дождитесь завершения синхронизации Gradle.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E3EE] bg-white p-5">
          <p className="text-xs font-medium text-[#7321D9] tabular-nums">03</p>
          <h2 className="mt-1 text-sm font-bold text-[#171421]">
            Соберите APK или запустите
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#635D72]">
            Нажмите Run на телефоне или выберите Build → Build APK(s) для установки файла.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E6E3EE] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr]">
          <aside className="border-b border-[#ECE9F2] bg-[#FAF9FC] p-3 lg:border-r lg:border-b-0">
            <p className="px-2.5 py-2 text-xs font-semibold text-[#6A6478]">
              Файлы проекта
            </p>
            <div className="max-h-[560px] space-y-0.5 overflow-y-auto">
              {files.map((file) => {
                const isActive = file.path === selectedFile.path;
                const Icon = file.language === 'markdown' ? FileText : FileCode2;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => {
                      setSelectedPath(file.path);
                      setCopied(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#F2EBFC] font-semibold text-[#5B18B0]'
                        : 'text-[#4F495E] hover:bg-[#EFECF5]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate font-mono">{file.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE9F2] px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold text-[#171421]">
                  {selectedFile.path}
                </p>
                <p className="mt-0.5 text-xs text-[#6A6478]">
                  {selectedFile.description}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2DEE9] bg-white px-3 text-xs font-medium text-[#171421] transition-colors hover:bg-[#F6F5F9]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Копировать код</span>
                  </>
                )}
              </button>
            </div>

            <div className="max-h-[560px] overflow-auto bg-[#171421] p-4 sm:p-5">
              <pre className="font-mono text-xs leading-relaxed text-[#EFECF7]">
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#6A6478]">
        Примечание: на Android 10+ система ограничивает скрытый запуск других приложений из фона, поэтому готовый проект использует активный экран и постоянное уведомление с кнопкой остановки. Также приложение генерирует новые уникальные UUID v4 в формате ссылки — принятие конкретного случайного кода зависит от проверки на сервере Яндекс Маркета.
      </p>
    </div>
  );
}
