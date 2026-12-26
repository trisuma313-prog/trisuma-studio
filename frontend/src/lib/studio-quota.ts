const QUOTA_KEY = 'trisuma_daily_quota_v1';
const CUSTOM_KEY_STORAGE = 'trisuma_custom_gemini_key_v1';
export const DAILY_ONLINE_LIMIT = 3;

interface QuotaState {
  date: string;
  used: number;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getCustomGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(CUSTOM_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setCustomGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(CUSTOM_KEY_STORAGE, cleaned);
    } else {
      localStorage.removeItem(CUSTOM_KEY_STORAGE);
    }
  } catch {
    // abaikan jika storage dibatasi browser
  }
}

export function clearCustomGeminiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CUSTOM_KEY_STORAGE);
  } catch {
    // abaikan
  }
}

export function hasCustomGeminiKey(): boolean {
  return getCustomGeminiKey().length >= 20;
}

export function getQuotaStatus(): {
  used: number;
  limit: number;
  remaining: number;
  date: string;
  usingCustomKey: boolean;
} {
  const today = todayKey();
  const usingCustomKey = hasCustomGeminiKey();

  if (typeof window === 'undefined') {
    return {
      used: 0,
      limit: DAILY_ONLINE_LIMIT,
      remaining: DAILY_ONLINE_LIMIT,
      date: today,
      usingCustomKey: false,
    };
  }

  if (usingCustomKey) {
    return {
      used: 0,
      limit: DAILY_ONLINE_LIMIT,
      remaining: 999,
      date: today,
      usingCustomKey: true,
    };
  }

  try {
    const raw = localStorage.getItem(QUOTA_KEY);
    const parsed: Partial<QuotaState> = raw ? JSON.parse(raw) : {};
    const used = parsed.date === today && typeof parsed.used === 'number' ? parsed.used : 0;
    return {
      used,
      limit: DAILY_ONLINE_LIMIT,
      remaining: Math.max(0, DAILY_ONLINE_LIMIT - used),
      date: today,
      usingCustomKey: false,
    };
  } catch {
    return {
      used: 0,
      limit: DAILY_ONLINE_LIMIT,
      remaining: DAILY_ONLINE_LIMIT,
      date: today,
      usingCustomKey: false,
    };
  }
}

export function consumeOnlineQuota(): {
  allowed: boolean;
  remaining: number;
  usingCustomKey: boolean;
} {
  if (hasCustomGeminiKey()) {
    return { allowed: true, remaining: 999, usingCustomKey: true };
  }

  const status = getQuotaStatus();
  if (status.remaining <= 0) {
    return { allowed: false, remaining: 0, usingCustomKey: false };
  }
  const next: QuotaState = {
    date: status.date,
    used: status.used + 1,
  };
  try {
    localStorage.setItem(QUOTA_KEY, JSON.stringify(next));
  } catch {
    // abaikan jika storage dibatasi browser
  }
  return {
    allowed: true,
    remaining: Math.max(0, DAILY_ONLINE_LIMIT - next.used),
    usingCustomKey: false,
  };
}

export function resetQuotaForDev(): void {
  try {
    localStorage.removeItem(QUOTA_KEY);
  } catch {
    // abaikan
  }
}

export type ExtraByokProvider = 'hf' | 'replicate' | 'fal';

const EXTRA_KEY_STORAGE: Record<ExtraByokProvider, string> = {
  hf: 'trisuma_custom_hf_token_v1',
  replicate: 'trisuma_custom_replicate_token_v1',
  fal: 'trisuma_custom_fal_key_v1',
};

export interface ByokKeys {
  gemini: string;
  hf: string;
  replicate: string;
  fal: string;
}

export function getCustomProviderKey(provider: ExtraByokProvider): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(EXTRA_KEY_STORAGE[provider]) || '').trim();
  } catch {
    return '';
  }
}

export function setCustomProviderKey(provider: ExtraByokProvider, key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(EXTRA_KEY_STORAGE[provider], cleaned);
    } else {
      localStorage.removeItem(EXTRA_KEY_STORAGE[provider]);
    }
  } catch {
    // abaikan jika storage dibatasi browser
  }
}

export function getAllByokKeys(): ByokKeys {
  return {
    gemini: getCustomGeminiKey(),
    hf: getCustomProviderKey('hf'),
    replicate: getCustomProviderKey('replicate'),
    fal: getCustomProviderKey('fal'),
  };
}

export function setAllByokKeys(keys: Partial<ByokKeys>): void {
  if (typeof keys.gemini === 'string') setCustomGeminiKey(keys.gemini);
  if (typeof keys.hf === 'string') setCustomProviderKey('hf', keys.hf);
  if (typeof keys.replicate === 'string') setCustomProviderKey('replicate', keys.replicate);
  if (typeof keys.fal === 'string') setCustomProviderKey('fal', keys.fal);
}

export function clearAllByokKeys(): void {
  clearCustomGeminiKey();
  setCustomProviderKey('hf', '');
  setCustomProviderKey('replicate', '');
  setCustomProviderKey('fal', '');
}

export function hasAnyByokKey(): boolean {
  return (
    hasCustomGeminiKey() ||
    getCustomProviderKey('hf').length >= 10 ||
    getCustomProviderKey('replicate').length >= 10 ||
    getCustomProviderKey('fal').length >= 10
  );
}
