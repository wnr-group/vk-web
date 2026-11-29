"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { changePassword, forgotPassword, resetPassword, staffLogin } from "@/app/staff/actions";
import { Turnstile } from "@/components/site/turnstile";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { idle, type FormState } from "@/lib/forms";

function Alert({ state }: { state: FormState }) {
  if (state.status === "error") {
    return (
      <p
        role="alert"
        className="rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
      >
        {state.message}
      </p>
    );
  }
  if (state.status === "success" && state.message) {
    return (
      <p
        role="status"
        className="rounded-[10px] border border-[#B9D3B3] bg-[#EEF5EC] px-4 py-3 text-sm text-success"
      >
        {state.message}
      </p>
    );
  }
  return null;
}

const errorsOf = (state: FormState) => (state.status === "error" ? (state.fieldErrors ?? {}) : {});

function LoginParams({ showNotice }: { showNotice: boolean }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  return (
    <>
      <input type="hidden" name="next" value={next} />
      {showNotice && params.get("expired") && (
        <p
          role="status"
          className="rounded-[10px] border border-highlight-line bg-highlight px-4 py-3 text-sm"
        >
          Your session has ended — please log in again.
        </p>
      )}
    </>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(staffLogin, idle);
  const errors = errorsOf(state);
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const big = "max-sm:min-h-13 max-sm:text-[17px]";
  return (
    <>
      <div className="flex flex-col gap-2.5 px-6 pb-8 sm:hidden">
        <h1 className="text-[28px] text-[#F3E3C3]">Staff login</h1>
        <p className="text-[15px] text-[#D9C6A8]">
          For VK team members. You’ll see only the work allotted to you.
        </p>
      </div>
      <div className="w-full flex-1 rounded-t-3xl bg-cream px-6 py-7 sm:flex-none sm:rounded-xl sm:border sm:border-line sm:bg-card sm:p-8">
        <form action={action} noValidate className="flex flex-col gap-4">
          <Suspense fallback={null}>
            <LoginParams showNotice={state.status === "idle"} />
          </Suspense>
          <div className="max-sm:hidden">
            <h1 className="text-[26px]">Staff login</h1>
            <p className="mt-1 text-[13px] text-muted">
              Admin and employees. Wholesale buyers use the{" "}
              <Link href="/wholesale/login" className="text-gold-text">
                wholesale login
              </Link>
              .
            </p>
          </div>
          <Field id="sl-u" label="Email, mobile or staff ID" error={errors.identifier}>
            <Input
              id="sl-u"
              name="identifier"
              autoComplete="username"
              defaultValue={values.identifier}
              invalid={!!errors.identifier}
              required
              className={big}
            />
          </Field>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sl-p" className="text-[13px] font-semibold">
                Password
              </label>
              <Link
                href="/staff/forgot-password"
                className="text-[13px] text-gold-text max-sm:hidden"
              >
                Forgot?
              </Link>
            </div>
            <Input
              id="sl-p"
              name="password"
              type="password"
              autoComplete="current-password"
              invalid={!!errors.password}
              required
              className={big}
            />
            {errors.password && <p className="mt-1.5 text-xs text-danger">{errors.password}</p>}
          </div>
          <div>
            <Checkbox
              id="sl-r"
              name="remember"
              defaultChecked
              label="Keep me logged in on this device"
            />
            <p className="-mt-2 text-xs text-muted">
              Ticked: stay signed in for 7 days. Not ticked: signed out after 20 minutes without
              activity.
            </p>
          </div>
          <Turnstile />
          <Alert state={state} />
          <SubmitButton block disabled={pending} className={big}>
            {pending ? "Logging in…" : "Log in"}
          </SubmitButton>
          <Link
            href="/staff/forgot-password"
            className="text-center text-sm text-gold-text underline underline-offset-2 sm:hidden"
          >
            Forgot password? Ask your admin to reset it
          </Link>
          <Link href="/" className="text-center text-[13px] font-semibold text-gold-text">
            ← Back to website
          </Link>
          <span className="text-center text-xs text-muted">
            Protected by invisible CAPTCHA · 5 failed attempts lock the account for 15 minutes
          </span>
        </form>
      </div>
    </>
  );
}

export function ChangePasswordForm({ forced, name }: { forced: boolean; name: string }) {
  const [state, action, pending] = useActionState(changePassword, idle);
  const errors = errorsOf(state);
  return (
    <Card className="w-full p-6 sm:p-8">
      <form action={action} noValidate className="flex flex-col gap-4">
        <div>
          <h1 className="text-[26px]">{forced ? "Choose your own password" : "Change password"}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {forced
              ? `Welcome, ${name}. You logged in with a temporary password — choose your own to continue.`
              : "Use at least 8 characters."}
          </p>
        </div>
        <Field
          id="cp-c"
          label={forced ? "Temporary password" : "Current password"}
          error={errors.current}
        >
          <Input
            id="cp-c"
            name="current"
            type="password"
            autoComplete="current-password"
            invalid={!!errors.current}
            required
          />
        </Field>
        <Field id="cp-n" label="New password" hint="At least 8 characters." error={errors.next}>
          <Input
            id="cp-n"
            name="next"
            type="password"
            autoComplete="new-password"
            invalid={!!errors.next}
            required
          />
        </Field>
        <Field id="cp-r" label="Repeat new password" error={errors.confirm}>
          <Input
            id="cp-r"
            name="confirm"
            type="password"
            autoComplete="new-password"
            invalid={!!errors.confirm}
            required
          />
        </Field>
        <Alert state={state} />
        <SubmitButton block disabled={pending}>
          {pending ? "Saving…" : "Save password"}
        </SubmitButton>
      </form>
    </Card>
  );
}

type AuthAction = (state: FormState, form: FormData) => Promise<FormState>;

export function ForgotPasswordForm({
  action: submit = forgotPassword,
  description = "Enter the email on your staff account and we'll send a reset link. Employees without an email: ask your admin to reset it.",
  loginHref = "/staff/login",
}: {
  action?: AuthAction;
  description?: string;
  loginHref?: string;
}) {
  const [state, action, pending] = useActionState(submit, idle);
  const errors = errorsOf(state);
  return (
    <Card className="w-full p-6 sm:p-8">
      <form action={action} noValidate className="flex flex-col gap-4">
        <div>
          <h1 className="text-[26px]">Forgot your password?</h1>
          <p className="mt-1 text-[13px] text-muted">{description}</p>
        </div>
        <Field id="fp-e" label="Email" error={errors.email}>
          <Input
            id="fp-e"
            name="email"
            type="email"
            autoComplete="email"
            invalid={!!errors.email}
            required
          />
        </Field>
        <Turnstile />
        <Alert state={state} />
        <SubmitButton block disabled={pending || state.status === "success"}>
          {pending ? "Sending…" : "Send reset link"}
        </SubmitButton>
        <Link href={loginHref} className="text-center text-[13px] font-semibold text-gold-text">
          ← Back to login
        </Link>
      </form>
    </Card>
  );
}

export function ResetPasswordForm({
  token,
  action: submit = resetPassword,
  loginHref = "/staff/login",
}: {
  token: string;
  action?: AuthAction;
  loginHref?: string;
}) {
  const [state, action, pending] = useActionState(submit, idle);
  const errors = errorsOf(state);
  if (state.status === "success") {
    return (
      <Card className="flex w-full flex-col gap-4 p-6 sm:p-8">
        <h1 className="text-[26px]">Password changed</h1>
        <Alert state={state} />
        <ButtonLink href={loginHref} block>
          Go to login
        </ButtonLink>
      </Card>
    );
  }
  return (
    <Card className="w-full p-6 sm:p-8">
      <form action={action} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="token" value={token} />
        <h1 className="text-[26px]">Choose a new password</h1>
        <Field id="rp-n" label="New password" hint="At least 8 characters." error={errors.next}>
          <Input
            id="rp-n"
            name="next"
            type="password"
            autoComplete="new-password"
            invalid={!!errors.next}
            required
          />
        </Field>
        <Field id="rp-r" label="Repeat new password" error={errors.confirm}>
          <Input
            id="rp-r"
            name="confirm"
            type="password"
            autoComplete="new-password"
            invalid={!!errors.confirm}
            required
          />
        </Field>
        <Alert state={state} />
        <SubmitButton block disabled={pending}>
          {pending ? "Saving…" : "Save new password"}
        </SubmitButton>
      </form>
    </Card>
  );
}
