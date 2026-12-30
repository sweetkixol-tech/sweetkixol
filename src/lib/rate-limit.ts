interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number | null;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout after 5 failures

const attemptsStore = new Map<string, AttemptRecord>();

function pruneExpired(now: number) {
  if (attemptsStore.size < 200) return;
  for (const [key, rec] of attemptsStore.entries()) {
    const expiredWindow = now - rec.firstAttemptAt > WINDOW_MS;
    const expiredLock = !rec.lockedUntil || rec.lockedUntil <= now;
    if (expiredWindow && expiredLock) {
      attemptsStore.delete(key);
    }
  }
}

export function checkLoginRateLimit(keys: string[]): {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  pruneExpired(now);

  let maxRetry = 0;
  let minRemaining = MAX_ATTEMPTS;

  for (const key of keys) {
    const rec = attemptsStore.get(key);
    if (!rec) continue;

    if (rec.lockedUntil && rec.lockedUntil > now) {
      maxRetry = Math.max(
        maxRetry,
        Math.ceil((rec.lockedUntil - now) / 1000)
      );
      minRemaining = 0;
    } else if (now - rec.firstAttemptAt <= WINDOW_MS) {
      minRemaining = Math.min(minRemaining, Math.max(0, MAX_ATTEMPTS - rec.count));
    }
  }

  return {
    allowed: maxRetry === 0,
    retryAfterSeconds: maxRetry,
    remainingAttempts: minRemaining,
  };
}

export function recordFailedLoginAttempt(keys: string[]): {
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  let locked = false;
  let retryAfterSeconds = 0;
  let minRemaining = MAX_ATTEMPTS;

  for (const key of keys) {
    const existing = attemptsStore.get(key);
    if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
      const next: AttemptRecord = {
        count: 1,
        firstAttemptAt: now,
        lockedUntil: null,
      };
      attemptsStore.set(key, next);
      minRemaining = Math.min(minRemaining, MAX_ATTEMPTS - 1);
      continue;
    }

    existing.count += 1;
    if (existing.count >= MAX_ATTEMPTS) {
      existing.lockedUntil = now + LOCKOUT_MS;
      locked = true;
      retryAfterSeconds = Math.ceil(LOCKOUT_MS / 1000);
      minRemaining = 0;
    } else {
      minRemaining = Math.min(minRemaining, MAX_ATTEMPTS - existing.count);
    }
    attemptsStore.set(key, existing);
  }

  return {
    locked,
    retryAfterSeconds,
    remainingAttempts: minRemaining,
  };
}

export function clearLoginRateLimit(keys: string[]): void {
  for (const key of keys) {
    attemptsStore.delete(key);
  }
}
