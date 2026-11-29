import type { ZodError } from "zod";

export type FieldErrors = Record<string, string>;

export type FormState<T = undefined> =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors?: FieldErrors;
      values?: Record<string, string>;
      at: number;
    }
  | { status: "success"; message?: string; data?: T; at: number };

export function failure(
  message: string,
  extra: { fieldErrors?: FieldErrors; values?: Record<string, string> } = {},
) {
  return { status: "error" as const, message, ...extra, at: Date.now() };
}

export function success<T>(data?: T, message?: string) {
  return { status: "success" as const, data, message, at: Date.now() };
}

export const idle = { status: "idle" } as const;

export function fieldErrors(error: ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

export function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export function checked(form: FormData, key: string) {
  return form.get(key) === "on" || form.get(key) === "true";
}

export function echo(form: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, text(form, k)]));
}
