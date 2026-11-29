import { z } from "zod";
import { getCurrentStaff } from "@/lib/auth/staff";
import { noStore, readJson } from "@/lib/http";
import { hitRateLimit, RULES } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";
import { OrderFileError, signOrderUpload } from "@/lib/services/order-files";

const bodySchema = z.object({ type: z.string().max(100), size: z.number().int().positive() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success)
    return Response.json({ error: "Choose a file to upload." }, { status: 400, headers: noStore });

  const staff = await getCurrentStaff();
  const isAdmin = staff?.role === "ADMIN" && !staff.mustChangePassword;
  if (!isAdmin && !(await hitRateLimit(RULES.orderUpload, await clientIp())).allowed) {
    return Response.json(
      { error: "Too many uploads from this connection. Please wait a few minutes." },
      { status: 429, headers: noStore },
    );
  }

  try {
    return Response.json(await signOrderUpload(parsed.data.type, parsed.data.size), {
      headers: noStore,
    });
  } catch (error) {
    if (error instanceof OrderFileError)
      return Response.json({ error: error.message }, { status: 400, headers: noStore });
    console.error("signOrderUpload failed", error);
    return Response.json(
      { error: "Uploads are not available right now. Please try again, or WhatsApp us the file." },
      { status: 502, headers: noStore },
    );
  }
}
