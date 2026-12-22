import { Code2, Download, History, Play, Settings } from 'lucide-react';

export type AppTab = 'cycle' | 'history' | 'settings' | 'android';

interface TopBarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onDownloadZip: () => void;
  isDownloading: boolean;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Play }[] = [
  { id: 'cycle', label: 'Цикл', icon: Play },
  { id: 'history', label: 'История', icon: History },
  { id: 'settings', label: 'Настройки', icon: Settings },
  { id: 'android', label: 'Android Studio', icon: Code2 },
];

export function TopBar({
  activeTab,
  onTabChange,
  onDownloadZip,
  isDownloading,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-14 border-b border-[#E6E3EE] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onTabChange('cycle')}
            className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#171421] transition-opacity hover:opacity-80"
          >
            Зверьки
          </button>

          <nav
            aria-label="Основная навигация"
            className="hidden items-center gap-7 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#7321D9]'
                      : 'text-[#5E586C] hover:text-[#171421]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-[17px] left-0 h-0.5 rounded-full bg-[#7321D9]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isDownloading}
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#171421] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2C273D] disabled:opacity-60 sm:text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isDownloading ? 'Сборка…' : 'Скачать ZIP'}</span>
          </button>
        </div>
      </header>

      <nav
        aria-label="Мобильная навигация"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-14 grid-cols-4 border-t border-[#E6E3EE] bg-white/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#7321D9]' : 'text-[#6A6478]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate whitespace-nowrap">
                {item.id === 'android' ? 'Проект' : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
