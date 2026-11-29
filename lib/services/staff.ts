import "server-only";
import type { StaffRole, StaffTeam } from "@prisma/client";
import { afterFailedLogin, CLEARED_LOCK, isLocked } from "@/lib/auth/lockout";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";
import { staffPasswordReset } from "@/lib/emails/templates";
import { normalizeIndianMobile } from "@/lib/phone";
import { recordAudit } from "./audit";
import { nextNumber } from "./counter";
import { sendEmail } from "./mailer";
import { consumeResetToken, issueResetToken } from "./password-reset";

export type LoginResult =
  | {
      ok: true;
      user: { id: string; role: StaffRole; sessionVersion: number; mustChangePassword: boolean };
    }
  | { ok: false; reason: "invalid" | "locked" | "deactivated" };

function findByIdentifier(identifier: string) {
  const value = identifier.trim();
  if (value.includes("@")) return prisma.user.findUnique({ where: { email: value.toLowerCase() } });
  const phone = normalizeIndianMobile(value);
  if (phone) return prisma.user.findUnique({ where: { phone } });
  return prisma.user.findUnique({ where: { staffCode: value.toUpperCase() } });
}

export async function authenticateStaff(
  identifier: string,
  password: string,
): Promise<LoginResult> {
  const user = await findByIdentifier(identifier);
  if (isLocked(user?.lockedUntil)) {
    await verifyPassword(password, null);
    return { ok: false, reason: "locked" };
  }
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) {
    if (user) {
      const next = afterFailedLogin(user.failedLoginCount);
      await prisma.user.update({ where: { id: user.id }, data: next.data });
      if (next.locked) {
        await recordAudit({
          actorType: "SYSTEM",
          entity: "staff",
          entityId: user.id,
          action: "locked",
        });
        return { ok: false, reason: "locked" };
      }
    }
    return { ok: false, reason: "invalid" };
  }
  if (user.status !== "ACTIVE") return { ok: false, reason: "deactivated" };
  await prisma.user.update({
    where: { id: user.id },
    data: { ...CLEARED_LOCK, lastLoginAt: new Date() },
  });
  return {
    ok: true,
    user: {
      id: user.id,
      role: user.role,
      sessionVersion: user.sessionVersion,
      mustChangePassword: user.mustChangePassword,
    },
  };
}

export async function getStaffById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      staffCode: true,
      role: true,
      team: true,
      status: true,
      mustChangePassword: true,
      sessionVersion: true,
    },
  });
}

export async function listStaff() {
  return prisma.user.findMany({
    orderBy: [{ status: "asc" }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      staffCode: true,
      role: true,
      team: true,
      status: true,
      lastLoginAt: true,
      mustChangePassword: true,
    },
  });
}

export type EmployeeInput = {
  name: string;
  phone: string;
  email: string | null;
  team: StaffTeam | null;
};

export class StaffConflictError extends Error {
  constructor(public field: "phone" | "email") {
    super(
      field === "phone"
        ? "Another staff member already uses this mobile number"
        : "Another staff member already uses this email",
    );
  }
}

async function assertUnique(input: { phone: string; email: string | null }, exceptId?: string) {
  const phoneTaken = await prisma.user.findFirst({
    where: { phone: input.phone, NOT: exceptId ? { id: exceptId } : undefined },
    select: { id: true },
  });
  if (phoneTaken) throw new StaffConflictError("phone");
  if (input.email) {
    const emailTaken = await prisma.user.findFirst({
      where: { email: input.email, NOT: exceptId ? { id: exceptId } : undefined },
      select: { id: true },
    });
    if (emailTaken) throw new StaffConflictError("email");
  }
}

export async function createStaff(
  input: EmployeeInput & { tempPassword: string; role?: StaffRole; mustChangePassword?: boolean },
  actorId: string | null,
) {
  await assertUnique(input);
  const passwordHash = await hashPassword(input.tempPassword);
  return prisma.$transaction(async (tx) => {
    const staffCode = await nextNumber(tx, "employee");
    const user = await tx.user.create({
      data: {
        name: input.name,
        phone: input.phone,
        email: input.email,
        team: input.team,
        role: input.role ?? "EMPLOYEE",
        staffCode,
        passwordHash,
        mustChangePassword: input.mustChangePassword ?? true,
      },
    });
    await recordAudit(
      {
        actorType: actorId ? "STAFF" : "SYSTEM",
        actorId,
        entity: "staff",
        entityId: user.id,
        action: "created",
        after: { name: user.name, role: user.role, team: user.team },
      },
      tx,
    );
    return user;
  });
}

export async function updateStaff(id: string, input: EmployeeInput, actorId: string) {
  await assertUnique(input, id);
  const before = await prisma.user.findUniqueOrThrow({
    where: { id },
    select: { name: true, phone: true, email: true, team: true },
  });
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: input });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "staff",
        entityId: id,
        action: "updated",
        before,
        after: input,
      },
      tx,
    );
  });
}

export async function resetStaffPassword(id: string, tempPassword: string, actorId: string) {
  const passwordHash = await hashPassword(tempPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        passwordHash,
        mustChangePassword: true,
        sessionVersion: { increment: 1 },
        ...CLEARED_LOCK,
      },
    });
    await recordAudit(
      { actorType: "STAFF", actorId, entity: "staff", entityId: id, action: "password-reset" },
      tx,
    );
  });
}

export class LastAdminError extends Error {
  constructor() {
    super("There must always be at least one active admin.");
  }
}

async function assertNotLastAdmin(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { role: true, status: true },
  });
  if (user?.role !== "ADMIN" || user.status !== "ACTIVE") return;
  const admins = await prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE" } });
  if (admins <= 1) throw new LastAdminError();
}

export async function setStaffRole(id: string, role: StaffRole, actorId: string) {
  if (role === "EMPLOYEE") await assertNotLastAdmin(id);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { role, sessionVersion: { increment: 1 } } });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "staff",
        entityId: id,
        action: role === "ADMIN" ? "promoted-to-admin" : "demoted-to-employee",
      },
      tx,
    );
  });
}

export async function setStaffStatus(id: string, active: boolean, actorId: string) {
  if (!active) await assertNotLastAdmin(id);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: { status: active ? "ACTIVE" : "DEACTIVATED", sessionVersion: { increment: 1 } },
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "staff",
        entityId: id,
        action: active ? "activated" : "deactivated",
      },
      tx,
    );
  });
}

export async function changeOwnPassword(id: string, current: string, next: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id },
    select: { passwordHash: true },
  });
  if (!(await verifyPassword(current, user.passwordHash))) return { ok: false as const };
  const updated = await prisma.user.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(next),
      mustChangePassword: false,
      sessionVersion: { increment: 1 },
    },
    select: { id: true, role: true, sessionVersion: true },
  });
  await recordAudit({
    actorType: "STAFF",
    actorId: id,
    entity: "staff",
    entityId: id,
    action: "password-changed",
  });
  return { ok: true as const, user: updated };
}

export async function requestStaffPasswordReset(email: string, origin: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, status: true },
  });
  if (!user || user.status !== "ACTIVE" || !user.email) return;
  const token = await issueResetToken("STAFF", user.id);
  const link = `${origin}/staff/reset-password?token=${token}`;
  await sendEmail({
    to: user.email,
    email: staffPasswordReset(user.name, link),
    template: "staff-password-reset",
    related: { type: "staff", id: user.id },
  });
}

export async function resetPasswordWithToken(token: string, next: string) {
  const passwordHash = await hashPassword(next);
  return consumeResetToken("STAFF", token, async (tx, ownerId) => {
    await tx.user.update({
      where: { id: ownerId },
      data: {
        passwordHash,
        mustChangePassword: false,
        sessionVersion: { increment: 1 },
        ...CLEARED_LOCK,
      },
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId: ownerId,
        entity: "staff",
        entityId: ownerId,
        action: "password-reset-by-email",
      },
      tx,
    );
  });
}
