export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

export function isLocked(lockedUntil: Date | null | undefined, now = new Date()) {
  return Boolean(lockedUntil && lockedUntil > now);
}

export function afterFailedLogin(failedLoginCount: number, now = new Date()) {
  const failed = failedLoginCount + 1;
  return failed >= MAX_FAILED_LOGINS
    ? {
        locked: true as const,
        data: {
          failedLoginCount: 0,
          lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000),
        },
      }
    : { locked: false as const, data: { failedLoginCount: failed } };
}

export const CLEARED_LOCK = { failedLoginCount: 0, lockedUntil: null };
