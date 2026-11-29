import { randomBytes } from "node:crypto";

export const TRACKING_TOKEN_BYTES = 24;

export function newTrackingToken() {
  return randomBytes(TRACKING_TOKEN_BYTES).toString("base64url");
}

export function isTrackingTokenShape(token: string) {
  return /^[A-Za-z0-9_-]{20,64}$/.test(token);
}
