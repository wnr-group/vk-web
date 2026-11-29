import { parseArgs } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { normalizeIndianMobile } from "@/lib/phone";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    phone: { type: "string" },
    email: { type: "string" },
    password: { type: "string" },
    role: { type: "string", default: "ADMIN" },
    reset: { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  console.error(
    'Usage: npm run staff:create -- --name "VK Admin" --phone 9840012345 --email admin@example.com --password "at-least-8-chars" [--role ADMIN|EMPLOYEE] [--reset]',
  );
  process.exit(1);
}

async function main() {
  const phone = values.phone ? normalizeIndianMobile(values.phone) : null;
  if (!phone) fail("--phone must be a valid 10-digit Indian mobile number");
  if (!values.password || values.password.length < 8)
    fail("--password must be at least 8 characters");
  const role = values.role === "EMPLOYEE" ? "EMPLOYEE" : "ADMIN";
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const passwordHash = await bcrypt.hash(values.password, 12);
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      if (!values.reset)
        fail(
          `A staff member with ${phone} already exists (${existing.staffCode}). Add --reset to set a new password.`,
        );
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash,
          mustChangePassword: false,
          status: "ACTIVE",
          failedLoginCount: 0,
          lockedUntil: null,
          sessionVersion: { increment: 1 },
        },
      });
      console.log(`Password reset for ${existing.name} (${existing.staffCode}).`);
      return;
    }
    if (!values.name) fail("--name is required for a new staff member");
    const user = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ value: number }[]>`
        INSERT INTO counters (name, value) VALUES ('employee', 1)
        ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
      const staffCode = `EMP-${String(rows[0].value).padStart(3, "0")}`;
      return tx.user.create({
        data: {
          name: values.name!,
          phone,
          email: values.email?.toLowerCase() || null,
          passwordHash,
          role,
          staffCode,
          mustChangePassword: false,
        },
      });
    });
    console.log(
      `Created ${role.toLowerCase()} ${user.name} (${user.staffCode}). Log in at /staff/login with ${phone}${user.email ? ` or ${user.email}` : ""}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
