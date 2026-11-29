"use server";

import { redirect } from "next/navigation";
import { clearSession, createSession } from "@/lib/auth/session";
import { checked, echo, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { clientIp, siteOrigin } from "@/lib/security/request";
import { hitRateLimit, RULES } from "@/lib/security/rate-limit";
import { TURNSTILE_FIELD, verifyTurnstile } from "@/lib/security/turnstile";
import {
  authenticateBuyer,
  BuyerConflictError,
  registerBuyer,
  requestBuyerReset,
  resetBuyerPassword,
} from "@/lib/services/buyers";
import { getSiteSettings } from "@/lib/services/settings";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/staff";
import { buyerLoginSchema, buyerRegisterSchema } from "@/lib/validation/wholesale";

const REGISTER_FIELDS = [
  "businessName",
  "businessType",
  "gstin",
  "cityState",
  "address",
  "contactName",
  "mobile",
  "email",
  "note",
];

export async function registerBuyerAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, REGISTER_FIELDS);
  const interests = form.getAll("interests").map(String);
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.buyerRegister, ip)).allowed)
    return failure("Too many applications from this connection. Please call or WhatsApp VK.", {
      values,
    });
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip)))
    return failure("We couldn't confirm you're not a robot. Please try again.", { values });
  const parsed = buyerRegisterSchema.safeParse({
    ...values,
    interests,
    password: text(form, "password"),
    terms: checked(form, "terms"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  let buyer;
  try {
    buyer = await registerBuyer(parsed.data, await siteOrigin());
  } catch (error) {
    if (error instanceof BuyerConflictError)
      return failure(error.message, { fieldErrors: { [error.field]: error.message }, values });
    throw error;
  }
  await createSession("buyer", { sub: buyer.id, v: buyer.sessionVersion, role: "BUYER" });
  redirect("/wholesale/pending");
}

export async function buyerLoginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const identifier = text(form, "identifier");
  const values = { identifier };
  const ip = await clientIp();
  if (!(await hitRateLimit(RULES.login, ip)).allowed)
    return failure("Too many login attempts from this connection. Please wait a few minutes.", {
      values,
    });
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), ip)))
    return failure("We couldn't confirm you're not a robot. Please try again.", { values });
  const parsed = buyerLoginSchema.safeParse({
    identifier,
    password: text(form, "password"),
    remember: checked(form, "remember"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
      values,
    });
  const result = await authenticateBuyer(parsed.data.identifier, parsed.data.password);
  if (!result.ok) {
    const { contact } = await getSiteSettings();
    const messages = {
      invalid: "That email/mobile and password don’t match. Try again or reset your password.",
      locked: "Too many failed attempts. This account is locked for 15 minutes.",
      pending:
        "Your account is waiting for VK’s approval. We’ll email you as soon as it’s approved.",
      hold: `Your account is on hold. Please contact VK on ${contact.phoneShort}.`,
    };
    return failure(messages[result.reason], { values });
  }
  await createSession(
    "buyer",
    { sub: result.buyer.id, v: result.buyer.sessionVersion, role: "BUYER" },
    parsed.data.remember,
  );
  redirect("/wholesale");
}

export async function buyerLogoutAction() {
  await clearSession("buyer");
  redirect("/wholesale/login");
}

export async function buyerForgotAction(_prev: FormState, form: FormData): Promise<FormState> {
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
  await requestBuyerReset(parsed.data.email, await siteOrigin());
  return success(
    undefined,
    "If that email belongs to a wholesale account, a reset link is on its way. It expires in 1 hour.",
  );
}

export async function buyerResetAction(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: text(form, "token"),
    next: text(form, "next"),
    confirm: text(form, "confirm"),
  });
  if (!parsed.success)
    return failure("Please check the highlighted fields.", {
      fieldErrors: fieldErrors(parsed.error),
    });
  const ok = await resetBuyerPassword(parsed.data.token, parsed.data.next);
  if (!ok) return failure("This reset link is invalid or has expired. Please request a new one.");
  return success(undefined, "Your password has been changed. You can log in now.");
}
