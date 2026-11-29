import { getCurrentStaff } from "@/lib/auth/staff";
import { noStore } from "@/lib/http";
import { normalizeIndianMobile } from "@/lib/phone";
import { findCustomerByPhone } from "@/lib/services/orders";

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return Response.json({ error: "Please log in again." }, { status: 401, headers: noStore });
  const phone = normalizeIndianMobile(new URL(request.url).searchParams.get("phone") ?? "");
  if (!phone) return Response.json({ customer: null }, { headers: noStore });
  const customer = await findCustomerByPhone(phone);
  return Response.json(
    {
      customer: customer
        ? {
            name: customer.name,
            email: customer.email,
            cityPin: [customer.city, customer.pin].filter(Boolean).join(" "),
            orders: customer._count.orders,
          }
        : null,
    },
    { headers: noStore },
  );
}
