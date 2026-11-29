export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

export function isLocked(lockedUntil: Date | null | undefined, now = new Date()) {
  return Boolean(lockedUntil && lockedUntil > now);
}

export function shouldLock(failedLoginCount: number) {
  return failedLoginCount >= MAX_FAILED_LOGINS;
}

export function lockData(now = new Date()) {
  return { failedLoginCount: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) };
}

export const FAILED_ATTEMPT = { failedLoginCount: { increment: 1 } };

export const CLEARED_LOCK = { failedLoginCount: 0, lockedUntil: null };
