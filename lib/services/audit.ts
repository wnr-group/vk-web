import "server-only";
import type { ActorType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export type AuditEntry = {
  actorType: ActorType;
  actorId?: string | null;
  actorName?: string | null;
  entity: string;
  entityId: string;
  action: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
};

async function resolveActorName(entry: AuditEntry, tx: Prisma.TransactionClient) {
  if (entry.actorName) return entry.actorName;
  if (!entry.actorId) return null;
  if (entry.actorType === "STAFF") {
    const staff = await tx.user.findUnique({
      where: { id: entry.actorId },
      select: { name: true },
    });
    return staff?.name ?? null;
  }
  if (entry.actorType === "BUYER") {
    const buyer = await tx.wholesaleBuyer.findUnique({
      where: { id: entry.actorId },
      select: { contactName: true, businessName: true },
    });
    return buyer ? `${buyer.contactName} (${buyer.businessName})` : null;
  }
  return null;
}

export async function recordAudit(entry: AuditEntry, tx: Prisma.TransactionClient = prisma) {
  const actorName = await resolveActorName(entry, tx);
  await tx.auditLog.create({
    data: { ...entry, actorId: entry.actorId ?? null, actorName },
  });
}
