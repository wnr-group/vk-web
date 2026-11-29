import { getCurrentBuyer } from "@/lib/auth/buyer";
import { getCurrentStaff } from "@/lib/auth/staff";
import { prisma } from "@/lib/db";
import { noStore } from "@/lib/http";
import { signedAttachmentUrl } from "@/lib/services/order-files";
import { getAttachment } from "@/lib/services/orders";
import { canEmployeeSeeAttachment } from "@/lib/services/work";

type Viewable = {
  orderId: string | null;
  workItemId: string | null;
  quoteRequestId: string | null;
  visibleToCustomer: boolean;
  visibleToEmployee: boolean;
};

async function allowed(attachment: Viewable, token: string | null) {
  const staff = await getCurrentStaff();
  if (staff && !staff.mustChangePassword) {
    if (staff.role === "ADMIN") return true;
    if (await canEmployeeSeeAttachment(staff.id, attachment)) return true;
  }
  if (attachment.quoteRequestId) {
    const buyer = await getCurrentBuyer();
    if (!buyer) return false;
    return (
      (await prisma.quoteRequest.count({
        where: { id: attachment.quoteRequestId, buyerId: buyer.id },
      })) > 0
    );
  }
  if (!token || !attachment.visibleToCustomer || !attachment.orderId) return false;
  const link = await prisma.trackingLink.findUnique({
    where: { token },
    select: { orderId: true, isActive: true },
  });
  return Boolean(link?.isActive && link.orderId === attachment.orderId);
}

export async function GET(request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const { id } = await ctx.params;
  const url = new URL(request.url);
  const attachment = await getAttachment(id);
  if (!attachment || !(await allowed(attachment, url.searchParams.get("t")))) {
    return new Response("Not found", { status: 404, headers: noStore });
  }
  const signed = await signedAttachmentUrl(
    attachment.key,
    attachment.fileName,
    url.searchParams.get("download") === "1",
  );
  if (!signed) return new Response("File unavailable", { status: 502, headers: noStore });
  return new Response(null, { status: 302, headers: { ...noStore, Location: signed } });
}
