import "server-only";
import { prisma } from "@/lib/db";

export async function subscribe(email: string, source: string | null) {
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: { unsubscribedAt: null },
    create: { email, source },
  });
}

export async function listSubscribers(page = 1, pageSize = 50) {
  const where = { unsubscribedAt: null };
  const [total, items] = await Promise.all([
    prisma.newsletterSubscriber.count({ where }),
    prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (Math.max(1, page) - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { total, items, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export function exportSubscribers() {
  return prisma.newsletterSubscriber.findMany({
    where: { unsubscribedAt: null },
    orderBy: { createdAt: "desc" },
    take: 20_000,
  });
}
