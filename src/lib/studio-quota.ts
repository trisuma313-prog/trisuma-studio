const QUOTA_KEY = 'trisuma_daily_quota_v1';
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

export function getQuotaStatus(): { used: number; limit: number; remaining: number; date: string } {
  const today = todayKey();
  if (typeof window === 'undefined') {
    return { used: 0, limit: DAILY_ONLINE_LIMIT, remaining: DAILY_ONLINE_LIMIT, date: today };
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
    };
  } catch {
    return { used: 0, limit: DAILY_ONLINE_LIMIT, remaining: DAILY_ONLINE_LIMIT, date: today };
  }
}

export function consumeOnlineQuota(): { allowed: boolean; remaining: number } {
  const status = getQuotaStatus();
  if (status.remaining <= 0) {
    return { allowed: false, remaining: 0 };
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
  return { allowed: true, remaining: Math.max(0, DAILY_ONLINE_LIMIT - next.used) };
}

export function resetQuotaForDev(): void {
  try {
    localStorage.removeItem(QUOTA_KEY);
  } catch {
    // abaikan
  }
}