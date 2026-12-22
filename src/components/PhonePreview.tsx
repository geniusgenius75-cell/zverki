import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Play,
  Square,
} from 'lucide-react';
import {
  type CycleConfig,
  type GeneratedLinkRecord,
  formatRuTime,
  formatShortCode,
} from '../utils/linkGenerator';

export const MASCOT_IMAGE_URL = '/assets/aistudio/405_d14e0dc4.png';

interface MascotAvatarProps {
  sizeClass: string;
  roundedClass: string;
}

export function MascotAvatar({ sizeClass, roundedClass }: MascotAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} flex items-center justify-center bg-[#7321D9] text-3xl font-bold text-white select-none`}
        aria-label="Зверьки"
      >
        З
      </div>
    );
  }

  return (
    <img
      src={MASCOT_IMAGE_URL}
      alt="Маскот приложения Зверьки"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${roundedClass} object-cover object-center`}
    />
  );
}

interface PhonePreviewProps {
  config: CycleConfig;
  isRunning: boolean;
  secondsLeft: number;
  sessionCount: number;
  latestRecord: GeneratedLinkRecord | null;
  totalUniqueCount: number;
  onToggleCycle: () => void;
  onGenerateSingle: () => void;
  onCopyUrl: (url: string, label?: string) => void;
  copiedKey: string | null;
}

export function PhonePreview({
  config,
  isRunning,
  secondsLeft,
  sessionCount,
  latestRecord,
  totalUniqueCount,
  onToggleCycle,
  onGenerateSingle,
  onCopyUrl,
  copiedKey,
}: PhonePreviewProps) {
  const progress = isRunning
    ? Math.min(
        100,
        Math.max(
          0,
          ((config.intervalSeconds - secondsLeft) / Math.max(1, config.intervalSeconds)) *
            100
        )
      )
    : 0;

  return (
    <section
      aria-label="Превью экрана Android"
      className="mx-auto w-full max-w-[390px] rounded-[36px] border border-[#DFDBE9] bg-white p-4 shadow-[0_20px_50px_-24px_rgba(38,20,66,0.22)]"
    >
      <div className="mb-3 flex items-center justify-between px-2 text-xs text-[#6E687C] tabular-nums">
        <span className="font-medium text-[#171421]">Зверьки</span>
        <span>Уникальных: {totalUniqueCount}</span>
      </div>

      {isRunning && config.showFloatingOverlay && (
        <div
          className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-[#171421] px-3.5 py-2.5 text-xs text-white"
          data-testid="overlay-preview"
        >
          <div className="min-w-0 truncate tabular-nums">
            Цикл активен · #{sessionCount} · {secondsLeft} с
          </div>
          <button
            type="button"
            onClick={onToggleCycle}
            className="shrink-0 whitespace-nowrap rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
          >
            Стоп
          </button>
        </div>
      )}

      <div className="rounded-[26px] bg-[#F6F5F9] p-5">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <MascotAvatar
              sizeClass="h-36 w-36"
              roundedClass="rounded-[30px] border border-[#E6E3EE]"
            />
          </div>

          <h2 className="text-xl font-bold tracking-tight text-[#171421]">
            {isRunning ? 'Автоматический цикл' : 'Готово к запуску'}
          </h2>
          <p className="mt-1 text-sm text-[#635D72] tabular-nums">
            {isRunning
              ? `За сессию: ${sessionCount} · Далее через ${secondsLeft} с`
              : `Интервал ${config.intervalSeconds} с · UUID v4 без повторов`}
          </p>

          <div
            className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E2F4]"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Прогресс до следующей ссылки"
          >
            <div
              className="h-full rounded-full bg-[#7321D9] transition-transform duration-300 ease-out"
              style={{
                width: '100%',
                transform: `scaleX(${progress / 100})`,
                transformOrigin: 'left center',
              }}
            />
          </div>

          <button
            type="button"
            onClick={onToggleCycle}
            data-testid="toggle-cycle-btn"
            className={`mt-5 flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 text-sm font-semibold text-white transition-colors ${
              isRunning
                ? 'bg-[#171421] hover:bg-[#2A253A]'
                : 'bg-[#7321D9] hover:bg-[#5B18B0]'
            }`}
          >
            {isRunning ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Остановить цикл</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Автоматический цикл</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onGenerateSingle}
            className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[#DDD8E9] bg-white px-4 text-sm font-medium text-[#171421] transition-colors hover:bg-[#F2EBFC]/60"
          >
            <ExternalLink className="h-4 w-4 text-[#7321D9]" aria-hidden="true" />
            <span>Создать одну ссылку</span>
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-[#E6E3EE] bg-white p-3.5 text-left">
          {latestRecord ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs text-[#6A6478] tabular-nums">
                <span>
                  #{latestRecord.iteration} · {formatRuTime(latestRecord.createdAt)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onCopyUrl(latestRecord.url, 'preview')}
                    aria-label="Скопировать последнюю ссылку"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5E586C] transition-colors hover:bg-[#F2EBFC] hover:text-[#7321D9]"
                  >
                    {copiedKey === 'preview' ? (
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <a
                    href={latestRecord.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Открыть последнюю ссылку в новой вкладке"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#7321D9] transition-colors hover:bg-[#F2EBFC]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
              <p
                className="mt-1.5 truncate font-mono text-xs font-medium text-[#7321D9]"
                title={latestRecord.petCode}
              >
                {formatShortCode(latestRecord.petCode)}
              </p>
              <p
                className="mt-0.5 truncate font-mono text-[11px] text-[#6A6478]"
                title={latestRecord.url}
              >
                {latestRecord.url}
              </p>
            </>
          ) : (
            <p className="py-1 text-center text-xs text-[#6A6478]">
              Нажмите «Автоматический цикл», чтобы создать первую ссылку.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
