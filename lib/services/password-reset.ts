import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Prisma, ResetOwner } from "@prisma/client";
import { prisma } from "@/lib/db";

const RESET_TTL_MS = 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueResetToken(ownerType: ResetOwner, ownerId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.create({
    data: {
      ownerType,
      ownerId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    },
  });
  return token;
}

export async function consumeResetToken(
  ownerType: ResetOwner,
  token: string,
  apply: (tx: Prisma.TransactionClient, ownerId: string) => Promise<void>,
) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.ownerType !== ownerType || record.usedAt || record.expiresAt < new Date())
    return false;
  return prisma.$transaction(async (tx) => {
    const used = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (used.count === 0) return false;
    await apply(tx, record.ownerId);
    return true;
  });
}
