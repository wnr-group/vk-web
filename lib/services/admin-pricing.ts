import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { recordAudit } from "./audit";
import { revalidateCatalog } from "./admin-catalog";

export type PricingChannel = "furnished" | "semi";

export async function listFurnishedPricing() {
  return prisma.product.findMany({
    where: { inFurnished: true, archivedAt: null },
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      furnishedPriceMode: true,
      furnishedPrice: true,
      stock: true,
      status: true,
      updatedAt: true,
    },
  });
}

export async function listSemiPricing() {
  return prisma.product.findMany({
    where: { inSemiFurnished: true, archivedAt: null },
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      semiBasePrice: true,
      semiPolishPrice: true,
      semiPolishExtraDays: true,
      status: true,
      updatedAt: true,
    },
  });
}

export async function lastPricingChange(channel: PricingChannel | "freeOrder") {
  const log = await prisma.auditLog.findFirst({
    where: { entity: "pricing", entityId: channel },
    orderBy: { createdAt: "desc" },
  });
  if (!log) return null;
  const actor = log.actorId
    ? await prisma.user.findUnique({ where: { id: log.actorId }, select: { name: true } })
    : null;
  return { at: log.createdAt, by: actor?.name ?? "System" };
}

export type FurnishedRow = {
  id: string;
  name: string;
  mode: "FIXED" | "QUOTE";
  price: number | null;
  stock: number | null;
  stockWas: number | null;
  version: string;
};

export class PricingChangedError extends Error {}
export type SemiRow = { id: string; version: string; base: number; polish: number; extraDays: number | null };

function pricingConflict(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")
    throw new PricingChangedError("A product changed while you were editing. Reload and try again.");
  throw error;
}

export async function saveFurnishedPricing(rows: FurnishedRow[], actorId: string) {
  const slugs = await prisma.$transaction(async (tx) => {
    const updated: string[] = [];
    for (const r of rows) {
      const stockChanged = r.stock !== r.stockWas;
      const p = await tx.product
        .update({
          where: { id: r.id, updatedAt: r.version, ...(stockChanged && { stock: r.stockWas }) },
          data: {
            furnishedPriceMode: r.mode,
            furnishedPrice: r.price,
            ...(stockChanged ? { stock: r.stock } : {}),
          },
          select: { slug: true },
        })
        .catch(pricingConflict);
      updated.push(p.slug);
    }
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "pricing",
        entityId: "furnished",
        action: "saved",
        after: rows,
      },
      tx,
    );
    return updated;
  });
  revalidateCatalog(slugs);
}

export async function saveSemiPricing(rows: SemiRow[], actorId: string) {
  const slugs = await prisma.$transaction(async (tx) => {
    const updated: string[] = [];
    for (const r of rows) {
      const p = await tx.product.update({
        where: { id: r.id, updatedAt: r.version },
        data: {
          semiBasePrice: r.base,
          semiPolishPrice: r.polish,
          semiPolishExtraDays: r.extraDays,
        },
        select: { slug: true },
      }).catch(pricingConflict);
      updated.push(p.slug);
    }
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "pricing",
        entityId: "semi",
        action: "saved",
        after: rows,
      },
      tx,
    );
    return updated;
  });
  revalidateCatalog(slugs);
}
