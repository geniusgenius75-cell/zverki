export interface CycleConfig {
  baseUrl: string;
  utmCampaign: string;
  utmContent: string;
  utmMedium: string;
  intervalSeconds: number;
  maxIterations: number; // 0 means unlimited
  targetPackage: string;
  openInBrowserFallback: boolean;
  showFloatingOverlay: boolean;
  keepScreenOn: boolean;
}

export interface GeneratedLinkRecord {
  id: string;
  petCode: string;
  url: string;
  createdAt: string;
  iteration: number;
  status: 'opened' | 'generated';
}

export const DEFAULT_CONFIG: CycleConfig = {
  baseUrl: 'https://market.yandex.ru/pets',
  utmCampaign: 'sharing_mechanics',
  utmContent: 'wheel_pets',
  utmMedium: 'sharing',
  intervalSeconds: 8,
  maxIterations: 0,
  targetPackage: 'ru.beru.android',
  openInBrowserFallback: true,
  showFloatingOverlay: true,
  keepScreenOn: true,
};

export const EXAMPLE_SEED_CODE = '4cb723d2-fba8-4815-95f4-686297202d11';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuidV4(value: string): boolean {
  return UUID_V4_REGEX.test(value.trim());
}

function randomHexByte(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint8Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0];
  }
  return Math.floor(Math.random() * 256);
}

/**
 * Generates a cryptographic RFC 4122 UUID v4 string.
 */
export function generateUuidV4(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID().toLowerCase();
  }

  const bytes = Array.from({ length: 16 }, () => randomHexByte());
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

/**
 * Guarantees a newly generated UUID v4 that does not exist in `usedCodes`.
 */
export function generateUniquePetCode(
  usedCodes: ReadonlySet<string>,
  generator: () => string = generateUuidV4,
  maxAttempts = 100
): string {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generator().toLowerCase();
    if (!usedCodes.has(candidate)) {
      return candidate;
    }
  }
  throw new Error('Не удалось сгенерировать уникальный код после максимального числа попыток.');
}

export function sanitizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return DEFAULT_CONFIG.baseUrl;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return DEFAULT_CONFIG.baseUrl;
    }
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return DEFAULT_CONFIG.baseUrl;
  }
}

export function buildPetUrl(petCode: string, config: CycleConfig): string {
  const base = sanitizeBaseUrl(config.baseUrl);
  const params = new URLSearchParams();
  params.set('pet_code', petCode.trim().toLowerCase());
  if (config.utmCampaign.trim()) {
    params.set('utm_campaign', config.utmCampaign.trim());
  }
  if (config.utmContent.trim()) {
    params.set('utm_content', config.utmContent.trim());
  }
  if (config.utmMedium.trim()) {
    params.set('utm_medium', config.utmMedium.trim());
  }
  return `${base}?${params.toString()}`;
}

export function createNextRecord(
  existingRecords: readonly GeneratedLinkRecord[],
  config: CycleConfig,
  status: 'opened' | 'generated' = 'generated',
  now: Date = new Date()
): GeneratedLinkRecord {
  const used = new Set(existingRecords.map((item) => item.petCode.toLowerCase()));
  used.add(EXAMPLE_SEED_CODE.toLowerCase());
  const petCode = generateUniquePetCode(used);
  const url = buildPetUrl(petCode, config);
  const iteration =
    existingRecords.length > 0
      ? Math.max(...existingRecords.map((r) => r.iteration)) + 1
      : 1;

  return {
    id: `${now.getTime()}-${petCode.slice(0, 8)}`,
    petCode,
    url,
    createdAt: now.toISOString(),
    iteration,
    status,
  };
}

export function validateConfig(config: CycleConfig): {
  valid: boolean;
  errors: Partial<Record<keyof CycleConfig, string>>;
} {
  const errors: Partial<Record<keyof CycleConfig, string>> = {};

  try {
    const parsed = new URL(config.baseUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      errors.baseUrl = 'Используйте адрес https:// или http://';
    }
  } catch {
    errors.baseUrl = 'Введите корректный URL (например, https://market.yandex.ru/pets)';
  }

  if (!Number.isFinite(config.intervalSeconds) || config.intervalSeconds < 2 || config.intervalSeconds > 300) {
    errors.intervalSeconds = 'Интервал должен быть от 2 до 300 секунд';
  }

  if (!Number.isFinite(config.maxIterations) || config.maxIterations < 0 || config.maxIterations > 10000) {
    errors.maxIterations = 'Укажите 0 (без лимита) или число от 1 до 10 000';
  }

  if (config.targetPackage.trim() && !/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(config.targetPackage.trim())) {
    errors.targetPackage = 'Некорректное имя пакета (пример: ru.beru.android)';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function formatShortCode(petCode: string): string {
  const clean = petCode.trim();
  if (clean.length <= 13) return clean;
  return `${clean.slice(0, 8)}…${clean.slice(-4)}`;
}

export function formatRuTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

export function formatRuDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}
