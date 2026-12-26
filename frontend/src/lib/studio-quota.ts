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