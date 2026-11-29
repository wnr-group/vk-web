import type { Metadata } from "next";
import { NewOrderForm, type NewOrderPrefill } from "@/components/admin/new-order-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatIndianMobile } from "@/lib/phone";
import { getEnquiry } from "@/lib/services/enquiries";
import { listOrderableProducts } from "@/lib/services/orders";

export const instant = false;

export const metadata: Metadata = { title: "Create order" };

export default async function NewOrderPage({ searchParams }: PageProps<"/admin/orders/new">) {
  await requireAdminPage();
  const sp = await searchParams;
  const enquiryRef = typeof sp.enquiry === "string" ? sp.enquiry : null;
  const [products, enquiry] = await Promise.all([
    listOrderableProducts(),
    enquiryRef ? getEnquiry(enquiryRef) : null,
  ]);
  const fromEnquiry = enquiry && !enquiry.convertedOrderId ? enquiry : null;
  const product = fromEnquiry?.productId
    ? products.find((p) => p.id === fromEnquiry.productId)
    : undefined;

  const prefill: NewOrderPrefill = {
    enquiryRef: fromEnquiry?.refNo ?? null,
    phone: fromEnquiry ? formatIndianMobile(fromEnquiry.phone) : "",
    name: fromEnquiry?.name ?? "",
    email: fromEnquiry?.email ?? "",
    cityPin: fromEnquiry?.city ?? "",
    description: fromEnquiry
      ? [fromEnquiry.productName, fromEnquiry.message].filter(Boolean).join(" — ")
      : "",
    category: product ? (product.inFurnished ? "FURNISHED" : "SEMI_FURNISHED") : "FREE",
    productId: product?.id ?? "",
    quantity:
      fromEnquiry?.quantity && /^\d+$/.test(fromEnquiry.quantity) ? fromEnquiry.quantity : "1",
  };

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title="Create order"
        subtitle={
          fromEnquiry
            ? `From enquiry ${fromEnquiry.refNo} — check the details and save`
            : "For orders taken by phone, WhatsApp or at the workshop"
        }
      />
      <PageBody>
        <NewOrderForm
          products={products.map((p) => ({
            id: p.id,
            name: p.name,
            inFurnished: p.inFurnished,
            inSemiFurnished: p.inSemiFurnished,
            furnishedPrice: p.furnishedPriceMode === "FIXED" ? p.furnishedPrice : null,
            semiBasePrice: p.semiBasePrice,
            semiPolishPrice: p.semiPolishPrice,
          }))}
          prefill={prefill}
        />
      </PageBody>
    </>
  );
}
