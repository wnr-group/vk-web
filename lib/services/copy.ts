import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { mergeCopy, type Copy } from "@/lib/copy";
import { prisma } from "@/lib/db";

export async function getCopy(): Promise<Copy> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const row = await prisma.setting.findUnique({ where: { key: "site.copy" } });
  return mergeCopy(row?.value);
}
