"use server";

import { redirect } from "next/navigation";
import { clearSession, createSession, sessionRemembered } from "@/lib/auth/session";
import { getCurrentStaff, homeFor } from "@/lib/auth/staff";
import { checked, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { clientIp, siteOrigin } from "@/lib/security/request";
import { hitRateLimit, RULES } from "@/lib/security/rate-limit";
import { TURNSTILE_FIELD, verifyTurnstile } from "@/lib/security/turnstile";
import {
  authenticateStaff,
  changeOwnPassword,
  requestStaffPasswordReset,
  resetPasswordWithToken,
} from "@/lib/services/staff";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "@/lib/validation/staff";

function safeNext(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value))
    return null;
  const url = new URL(value, "http://local.invalid");
  if (url.origin !== "http://local.invalid" || url.pathname.startsWith("/staff")) return null;
  return `${url.pathname}${url.search}`;
}

const LOGIN_ERRORS = {
  invalid:
    "That email, mobile or staff ID and password don't match. Try again or reset your password.",
  locked: "Too many failed attempts. This account is locked for 15 minutes.",
  deactivated: "This account is deactivated. Please contact the VK admin.",
} as const;

export async function staffLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const identifier = text(form, "identifier");
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.login, ip)).allowed)
    return failure("Too many login attempts from this connection. Please wait a few minutes.", {
      values: { identifier },
    });
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip)))
    return failure("We couldn't confirm you're not a robot. Please try again.", {
      values: { identifier },
    });

  const parsed = loginSchema.safeParse({
    identifier,
    password: text(form, "password"),
    remember: checked(form, "remember"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values: { identifier },
    });

  const result = await authenticateStaff(parsed.data.identifier, parsed.data.password);
  if (!result.ok) return failure(LOGIN_ERRORS[result.reason], { values: { identifier } });

  await createSession(
    "staff",
    { sub: result.user.id, v: result.user.sessionVersion, role: result.user.role },
    parsed.data.remember,
  );
  if (result.user.mustChangePassword) redirect("/staff/change-password");
  redirect(safeNext(text(form, "next")) ?? homeFor(result.user.role));
}

export async function staffLogout() {
  await clearSession("staff");
  redirect("/staff/login");
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/staff/login");
  const parsed = changePasswordSchema.safeParse({
    current: text(form, "current"),
    next: text(form, "next"),
    confirm: text(form, "confirm"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
    });
  const result = await changeOwnPassword(staff.id, parsed.data.current, parsed.data.next);
  if (!result.ok)
    return failure("Your current password is not correct.", {
      fieldErrors: { current: "Your current password is not correct" },
    });
  await createSession(
    "staff",
    { sub: result.user.id, v: result.user.sessionVersion, role: result.user.role },
    await sessionRemembered("staff"),
  );
  redirect(homeFor(result.user.role));
}

export async function forgotPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.passwordReset, ip)).allowed)
    return failure("Too many requests. Please try again in an hour.");
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip)))
    return failure("We couldn't confirm you're not a robot. Please try again.");
  const parsed = forgotPasswordSchema.safeParse({ email: text(form, "email") });
  if (!parsed.success)
    return failure(parsed.error.issues[0]?.message ?? "Enter a valid email", {
      fieldErrors: fieldErrors(parsed.error),
    });
  await requestStaffPasswordReset(parsed.data.email, await siteOrigin());
  return success(
    undefined,
    "If that email belongs to a staff account, a reset link is on its way. It expires in 1 hour.",
  );
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: text(form, "token"),
    next: text(form, "next"),
    confirm: text(form, "confirm"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
    });
  const ok = await resetPasswordWithToken(parsed.data.token, parsed.data.next);
  if (!ok) return failure("This reset link is invalid or has expired. Please request a new one.");
  return success(undefined, "Your password has been changed. You can log in now.");
}
