"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import Link from "next/link";
import { useActionState, useState } from "react";
import {
  addEmployee,
  editEmployee,
  resetPassword,
  type Credentials,
} from "@/app/admin/(panel)/employees/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { idle, type FormState } from "@/lib/forms";
import { formatIndianMobile, whatsappLink } from "@/lib/phone";
import { TEAM_LABELS } from "@/lib/validation/staff";
import { keepValuesOnSubmit } from "@/lib/keep-values";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

function randomPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const part = Array.from(bytes.slice(0, 4), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `vk-${part}-${10 + (bytes[4] % 90)}`;
}

function CredentialsCard({
  credentials,
  loginUrl,
}: {
  credentials: Credentials;
  loginUrl: string;
}) {
  const message = `Hello ${credentials.name}, your Lakshmi Wood Carvings staff login:\nLogin: ${formatIndianMobile(credentials.phone)} (or ${credentials.staffCode})\nTemporary password: ${credentials.password}\nOpen ${loginUrl} — you'll be asked to choose your own password.`;
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-[10px] border border-[#B9D3B3] bg-[#EEF5EC] p-4 text-sm"
    >
      <strong>Login ready for {credentials.name}</strong>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted">Login</dt>
        <dd>
          {formatIndianMobile(credentials.phone)} · {credentials.staffCode}
        </dd>
        <dt className="text-muted">Temporary password</dt>
        <dd className="font-mono font-semibold">{credentials.password}</dd>
      </dl>
      <p className="text-xs text-muted">
        Shown only once. They must choose their own password at first login.
      </p>
      <a
        href={whatsappLink(credentials.phone, message)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass({ variant: "whatsapp", size: "sm" }, "self-start")}
      >
        <Icon name="whatsapp" size="s" /> Send login on WhatsApp
      </a>
    </div>
  );
}

export function AddEmployeePanel({
  loginUrl,
  initialPassword,
}: {
  loginUrl: string;
  initialPassword: string;
}) {
  const [round, setRound] = useState(0);
  return (
    <AddEmployeeForm
      key={round}
      loginUrl={loginUrl}
      initialPassword={round === 0 ? initialPassword : null}
      onAnother={() => setRound((r) => r + 1)}
    />
  );
}

function AddEmployeeForm({
  loginUrl,
  initialPassword,
  onAnother,
}: {
  loginUrl: string;
  initialPassword: string | null;
  onAnother: () => void;
}) {
  const [state, action, pending] = useActionState<FormState<Credentials>, FormData>(
    addEmployee,
    idle,
  );
  const [password, setPassword] = useState(() => initialPassword ?? randomPassword());
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};

  return (
    <Card className="flex flex-col gap-3.5 border-gold p-[22px]">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px]">Add employee</h2>
        <Link
          href="/admin/employees"
          aria-label="Close"
          className={buttonClass({ variant: "text", size: "sm" })}
        >
          ✕
        </Link>
      </div>
      {state.status === "success" && state.data ? (
        <>
          <CredentialsCard credentials={state.data} loginUrl={loginUrl} />
          <Button variant="line" onClick={onAnother}>
            Add another employee
          </Button>
        </>
      ) : (
        <form action={action} noValidate className="flex flex-col gap-3.5">
          <Field id="ae-n" label="Full name" required error={errors.name}>
            <Input
              id="ae-n"
              name="name"
              defaultValue={values.name}
              invalid={!!errors.name}
              required
            />
          </Field>
          <Field id="ae-p" label="Mobile (login)" required error={errors.phone}>
            <Input
              id="ae-p"
              name="phone"
              type="tel"
              inputMode="tel"
              defaultValue={values.phone}
              invalid={!!errors.phone}
              required
            />
          </Field>
          <Field
            id="ae-e"
            label="Email (optional)"
            hint="Lets them reset their own password."
            error={errors.email}
          >
            <Input
              id="ae-e"
              name="email"
              type="email"
              defaultValue={values.email}
              invalid={!!errors.email}
              aria-describedby="ae-e-hint"
            />
          </Field>
          <Field id="ae-t" label="Skill / team">
            <Select id="ae-t" name="team" defaultValue={values.team ?? "CARVING"}>
              {Object.entries(TEAM_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="ae-pw"
            label="Temporary password"
            hint="They’ll be asked to change it on first login."
            error={errors.tempPassword}
          >
            <div className="flex gap-2">
              <Input
                id="ae-pw"
                name="tempPassword"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="font-mono"
                invalid={!!errors.tempPassword}
                aria-describedby="ae-pw-hint"
              />
              <Button
                variant="line"
                size="sm"
                className="min-h-11"
                onClick={() => setPassword(randomPassword())}
              >
                New
              </Button>
            </div>
          </Field>
          <Checkbox id="ae-s" name="share" label="Send login details on WhatsApp" defaultChecked />
          {state.status === "error" && (
            <p role="alert" className="text-sm text-danger">
              {state.message}
            </p>
          )}
          <SubmitButton block disabled={pending}>
            {pending ? "Creating…" : "Create login"}
          </SubmitButton>
          <p className="text-xs text-muted">
            Role: Employee — can view and update only their own jobs.
          </p>
        </form>
      )}
    </Card>
  );
}

export type EditableStaff = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  team: string | null;
  staffCode: string;
};

export function EditEmployeePanel({ staff, loginUrl }: { staff: EditableStaff; loginUrl: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    editEmployee.bind(null, staff.id),
    idle,
  );
  const [resetState, resetAction, resetting] = useActionState<FormState<Credentials>>(
    resetPassword.bind(null, staff.id, staff.name, staff.phone, staff.staffCode),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};

  return (
    <Card className="flex flex-col gap-3.5 border-gold p-[22px]">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px]">Edit {staff.name}</h2>
        <Link
          href="/admin/employees"
          aria-label="Close"
          className={buttonClass({ variant: "text", size: "sm" })}
        >
          ✕
        </Link>
      </div>
      <form
        action={action}
        onSubmit={keepValuesOnSubmit(action)}
        noValidate
        className="flex flex-col gap-3.5"
      >
        <Field id="ee-n" label="Full name" required error={errors.name}>
          <Input
            id="ee-n"
            name="name"
            defaultValue={values.name ?? staff.name}
            invalid={!!errors.name}
            required
          />
        </Field>
        <Field id="ee-p" label="Mobile (login)" required error={errors.phone}>
          <Input
            id="ee-p"
            name="phone"
            type="tel"
            defaultValue={values.phone ?? formatIndianMobile(staff.phone)}
            invalid={!!errors.phone}
            required
          />
        </Field>
        <Field id="ee-e" label="Email (optional)" error={errors.email}>
          <Input
            id="ee-e"
            name="email"
            type="email"
            defaultValue={values.email ?? staff.email ?? ""}
            invalid={!!errors.email}
          />
        </Field>
        <Field id="ee-t" label="Skill / team">
          <Select id="ee-t" name="team" defaultValue={values.team ?? staff.team ?? ""}>
            <option value="">— None —</option>
            {Object.entries(TEAM_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-danger">
            {state.message}
          </p>
        )}
        {state.status === "success" && (
          <p role="status" className="text-sm text-success">
            ✓ {state.message}
          </p>
        )}
        <SubmitButton block disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </SubmitButton>
      </form>

      <div className="flex flex-col gap-2.5 border-t border-line pt-3.5">
        <h3 className="font-sans text-sm font-semibold">Password</h3>
        {resetState.status === "success" && resetState.data ? (
          <CredentialsCard credentials={resetState.data} loginUrl={loginUrl} />
        ) : (
          <form action={resetAction} id="reset">
            <SubmitButton variant="line" size="sm" disabled={resetting}>
              {resetting ? "Resetting…" : "Reset password"}
            </SubmitButton>
            <p className="mt-1.5 text-xs text-muted">
              Creates a new temporary password and logs them out everywhere.
            </p>
          </form>
        )}
      </div>
    </Card>
  );
}
