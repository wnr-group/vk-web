import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryStatusForm } from "@/components/admin/enquiry-status-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, enquiryStatusTone } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/dates";
import { formatIndianMobile, whatsappLink } from "@/lib/phone";
import { getEnquiry, getEnquiryActivity } from "@/lib/services/enquiries";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPES } from "@/lib/validation/enquiry";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/admin/enquiries/[refNo]">): Promise<Metadata> {
  return { title: (await params).refNo };
}

const ACTION_LABELS: Record<string, string> = {
  created: "Enquiry received from the website",
  updated: "Updated",
};

export default async function EnquiryPage({ params }: PageProps<"/admin/enquiries/[refNo]">) {
  await requireAdminPage();
  const { refNo } = await params;
  const enquiry = await getEnquiry(refNo);
  if (!enquiry) notFound();
  const activity = await getEnquiryActivity(enquiry.id);
  const statusLabel = ENQUIRY_STATUS_LABELS[enquiry.status];
  const firstName = enquiry.name.split(" ")[0];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/quotes?tab=enquiries", label: "Enquiries" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {enquiry.refNo} <Chip tone={enquiryStatusTone[statusLabel]}>{statusLabel}</Chip>
          </span>
        }
        subtitle={`${ENQUIRY_TYPES[enquiry.type]} · received ${formatDateTime(enquiry.createdAt)}${enquiry.sourcePage ? ` from ${enquiry.sourcePage}` : ""}`}
      />
      <PageBody className="lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-[2_1_0] flex-col gap-6">
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-lg">Message</h2>
            <p className="text-[15px] leading-relaxed whitespace-pre-line">{enquiry.message}</p>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {enquiry.productName && (
                <div>
                  <dt className="text-muted">Product</dt>
                  <dd className="font-medium">
                    {enquiry.product ? (
                      <Link
                        href={`/products/${enquiry.product.slug}`}
                        target="_blank"
                        className="text-gold-text"
                      >
                        {enquiry.productName} ↗
                      </Link>
                    ) : (
                      enquiry.productName
                    )}
                  </dd>
                </div>
              )}
              {enquiry.quantity && (
                <div>
                  <dt className="text-muted">Quantity</dt>
                  <dd className="font-medium">{enquiry.quantity}</dd>
                </div>
              )}
              {enquiry.city && (
                <div>
                  <dt className="text-muted">City</dt>
                  <dd className="font-medium">{enquiry.city}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted">WhatsApp updates</dt>
                <dd className="font-medium">{enquiry.whatsappOptIn ? "Yes, please" : "No"}</dd>
              </div>
            </dl>
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-lg">Activity</h2>
            <ol className="flex flex-col gap-2.5 text-sm">
              {activity.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap justify-between gap-2 border-b border-line-soft pb-2.5 last:border-b-0 last:pb-0"
                >
                  <span>
                    {ACTION_LABELS[a.action] ?? a.action}
                    {a.action === "updated" &&
                    a.after &&
                    typeof a.after === "object" &&
                    "status" in a.after
                      ? ` → ${ENQUIRY_STATUS_LABELS[(a.after as { status: keyof typeof ENQUIRY_STATUS_LABELS }).status]}`
                      : ""}
                  </span>
                  <span className="text-muted">{formatDateTime(a.createdAt)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="flex min-w-0 flex-[1_1_0] flex-col gap-6 lg:max-w-[380px]">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-lg">{enquiry.name}</h2>
            <p className="text-sm">{formatIndianMobile(enquiry.phone)}</p>
            {enquiry.email && <p className="text-sm break-all">{enquiry.email}</p>}
            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${enquiry.phone}`}
                className={buttonClass({ variant: "line", size: "sm" })}
              >
                <Icon name="phone" size="s" /> Call
              </a>
              <a
                href={whatsappLink(
                  enquiry.phone,
                  `Hello ${firstName}, thank you for your enquiry ${enquiry.refNo} with Lakshmi Wood Carvings.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "whatsapp", size: "sm" })}
              >
                <Icon name="whatsapp" size="s" /> WhatsApp
              </a>
              {enquiry.email && (
                <a
                  href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Your enquiry ${enquiry.refNo}`)}`}
                  className={buttonClass({ variant: "line", size: "sm" })}
                >
                  <Icon name="mail" size="s" /> Email
                </a>
              )}
            </div>
          </Card>
          <Card className="flex flex-col gap-2.5 p-5">
            <h2 className="text-lg">Order</h2>
            {enquiry.convertedOrder ? (
              <>
                <p className="text-sm">
                  This enquiry became order {enquiry.convertedOrder.orderNo}.
                </p>
                <Link
                  href={`/admin/orders/${enquiry.convertedOrder.orderNo}`}
                  className={buttonClass({ variant: "line", size: "sm" }, "self-start")}
                >
                  Open order {enquiry.convertedOrder.orderNo}
                </Link>
              </>
            ) : (
              <>
                <p className="text-[13px] text-muted">
                  Customer said yes? Turn this enquiry into an order — the details are filled in for
                  you.
                </p>
                <Link
                  href={`/admin/orders/new?enquiry=${enquiry.refNo}`}
                  className={buttonClass({ size: "sm" }, "self-start")}
                >
                  Create order from this enquiry
                </Link>
              </>
            )}
          </Card>
          <EnquiryStatusForm
            id={enquiry.id}
            refNo={enquiry.refNo}
            status={enquiry.status}
            adminNote={enquiry.adminNote}
          />
          {enquiry.handledBy && (
            <p className="text-xs text-muted">Last handled by {enquiry.handledBy.name}</p>
          )}
        </aside>
      </PageBody>
    </>
  );
}
