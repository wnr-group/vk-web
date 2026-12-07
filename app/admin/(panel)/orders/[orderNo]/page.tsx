import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AddFiles,
  CancelOrder,
  LinkPanel,
  NoteForm,
  PricingForm,
  ShipmentForm,
  StatusStepper,
} from "@/components/admin/order-panels";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Divider } from "@/components/ui/primitives";
import { PrintButton } from "@/components/ui/print-button";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDate, formatDateTime, formatShortDateTime } from "@/lib/dates";
import { formatBytes } from "@/lib/files";
import { paiseToRupeesInput } from "@/lib/format";
import {
  formatSize,
  ITEM_CATEGORY_LABELS,
  ITEM_CATEGORY_TONE,
  joinParts,
  ORDER_SOURCE_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
} from "@/lib/orders";
import { formatIndianMobile, whatsappLink } from "@/lib/phone";
import { siteOrigin } from "@/lib/security/request";
import { trackingUrl } from "@/lib/services/order-shared";
import { getOrder } from "@/lib/services/orders";
import { listActiveEmployees, listOrderWork } from "@/lib/services/work";
import { TEAM_LABELS } from "@/lib/validation/staff";
import { dueInfo } from "@/lib/work";
import { OnlineItemsCard, PaymentCard } from "@/components/admin/online-order";
import { WorkAllocation } from "@/components/admin/work-allocation";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/admin/orders/[orderNo]">): Promise<Metadata> {
  return { title: (await params).orderNo };
}

export default async function OrderPage({
  params,
  searchParams,
}: PageProps<"/admin/orders/[orderNo]">) {
  await requireAdminPage();
  const [{ orderNo }, sp] = await Promise.all([params, searchParams]);
  const order = await getOrder(orderNo);
  if (!order) notFound();
  const [origin, work, employees] = await Promise.all([
    siteOrigin(),
    listOrderWork(order.id),
    listActiveEmployees(),
  ]);

  const item = order.items[0];
  const link = order.trackingLinks[0] ?? null;
  const url = link ? trackingUrl(origin, link.token) : null;
  const firstName = order.contactName.split(" ")[0];
  const category = item?.category ?? "FREE";
  const ref = { orderId: order.id, orderNo: order.orderNo };
  const online = order.payments.length > 0 || order.kind === "WHOLESALE";
  const facts: [string, string | null][] = [
    ["Item", item && item.category !== "FREE" ? item.productName : (item?.itemType ?? null)],
    ["Size", item ? formatSize(item) : null],
    ["Qty", item ? String(item.quantity) : null],
    ["Wood / finish", item ? joinParts(item.wood, item.finish) : null],
    ["Polishing", item?.polish == null ? null : item.polish ? "Yes" : "No"],
    ["Needed by", order.neededBy ? formatDate(order.neededBy) : null],
    ["Budget", order.budgetRange],
    ["Deliver to", joinParts(order.city, order.pin)],
  ];
  const openedText = link
    ? link.openCount > 0
      ? `Opened ${link.openCount} time${link.openCount === 1 ? "" : "s"} · last ${link.lastOpenedAt ? formatShortDateTime(link.lastOpenedAt) : "—"}`
      : "Not opened yet"
    : "No link yet";

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {order.orderNo}
            <Chip tone={ITEM_CATEGORY_TONE[category]}>{ITEM_CATEGORY_LABELS[category]}</Chip>
            <Chip tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Chip>
          </span>
        }
        subtitle={`${order.title} · created ${formatDate(order.createdAt)} from ${ORDER_SOURCE_LABELS[order.source]}${order.enquiry ? ` (${order.enquiry.refNo})` : ""}${order.createdBy ? ` by ${order.createdBy.name}` : ""}`}
        actions={
          <div className="flex flex-wrap items-start gap-2.5 print:hidden">
            <PrintButton label="Print job sheet" />
            {order.status !== "CANCELLED" && (
              <CancelOrder {...ref} hasEmail={Boolean(order.contactEmail)} />
            )}
          </div>
        }
      />

      <PageBody className="flex-row flex-wrap items-start">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {order.status === "CANCELLED" && order.cancelReason && (
            <Card className="border-danger-line bg-chip-bad p-4 text-sm text-danger">
              Cancelled {order.cancelledAt ? formatDateTime(order.cancelledAt) : ""} —{" "}
              {order.cancelReason}
            </Card>
          )}

          {online ? (
            <OnlineItemsCard
              order={order}
              title={
                order.kind === "WHOLESALE"
                  ? `Items from quote ${order.quoteRequest?.quoteNo ?? ""}`.trim()
                  : "Items bought online"
              }
            />
          ) : (
            <Card className="flex flex-col gap-3.5 p-5">
              <h2 className="text-[19px]">Customer&apos;s request</h2>
              {item?.description && (
                <p className="text-[15px] leading-relaxed whitespace-pre-line">
                  “{item.description}”
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}>
                      <div className="text-xs text-muted">{k}</div>
                      {v}
                    </div>
                  ))}
              </div>
              {order.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {order.attachments.map((a) => (
                    <a
                      key={a.id}
                      href={`/api/files/${a.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-[120px] flex-col gap-1 text-xs text-espresso no-underline"
                    >
                      {a.contentType.startsWith("image/") ? (
                        <Image
                          src={`/api/files/${a.id}`}
                          alt={a.fileName}
                          width={120}
                          height={90}
                          unoptimized
                          className="h-[90px] w-[120px] rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex h-[90px] w-[120px] flex-col items-center justify-center gap-1.5 rounded-[10px] border border-line bg-white font-semibold">
                          <span className="rounded bg-[#9A3324] px-1.5 py-0.5 text-[11px] font-bold text-white">
                            PDF
                          </span>
                        </span>
                      )}
                      <span className="truncate">{a.fileName}</span>
                      <span className="text-muted">{formatBytes(a.sizeBytes)}</span>
                    </a>
                  ))}
                </div>
              )}
              <AddFiles {...ref} />
              <Divider />
              <PricingForm
                {...ref}
                quotedPrice={paiseToRupeesInput(order.quotedPrice)}
                advanceReceived={
                  order.advanceReceived ? paiseToRupeesInput(order.advanceReceived) : ""
                }
                promisedReadyDate={
                  order.promisedReadyDate ? order.promisedReadyDate.toISOString().slice(0, 10) : ""
                }
              />
            </Card>
          )}

          <WorkAllocation
            {...ref}
            cancelled={order.status === "CANCELLED"}
            employees={employees.map((e) => ({
              id: e.id,
              name: e.name,
              teamLabel: e.team ? TEAM_LABELS[e.team] : null,
            }))}
            rows={work.map((w) => {
              const due = dueInfo(w);
              return {
                id: w.id,
                title: w.title,
                instructions: w.instructions,
                assigneeId: w.assignee.id,
                assigneeName: w.assignee.name,
                priority: w.priority,
                dueDate: w.dueDate ? w.dueDate.toISOString().slice(0, 10) : "",
                dueText: w.dueDate || w.status === "COMPLETED" ? due.text : "—",
                late: due.late,
                status: w.status,
                lastNote: w.updates[0]?.note ?? null,
                photos: w.attachments.map((a) => ({
                  id: a.id,
                  fileName: a.fileName,
                  isImage: a.contentType.startsWith("image/"),
                })),
              };
            })}
          />

          <Card className="flex flex-col gap-3.5 p-5">
            <h2 className="text-[19px]">Notes</h2>
            <div className="print:hidden">
              <NoteForm
                {...ref}
                phone={order.contactPhone}
                firstName={firstName}
                trackingUrl={link?.isActive ? url : null}
              />
            </div>
            {order.notes.length === 0 ? (
              <p className="text-[13px] text-muted">No notes yet.</p>
            ) : (
              order.notes.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col gap-1 rounded-[10px] px-3.5 py-3 text-sm ${n.visibleToCustomer ? "bg-[#EEF5EC]" : "bg-sand"}`}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <Chip tone={n.visibleToCustomer ? "ok" : "mute"}>
                      {n.visibleToCustomer ? "Shown to customer" : "Internal only"}
                    </Chip>
                    <span className="text-xs text-muted">
                      {n.authorName} · {formatShortDateTime(n.createdAt)}
                      {n.sentOnWhatsapp ? " · WhatsApp" : ""}
                    </span>
                  </div>
                  <span className="whitespace-pre-line">{n.body}</span>
                </div>
              ))
            )}
          </Card>
        </div>

        <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <StatusStepper
            {...ref}
            status={order.status}
            hasEmail={Boolean(order.contactEmail)}
            paymentStatus={order.paymentStatus}
          />
          <PaymentCard order={order} />
          <div className="print:hidden">
            <LinkPanel
              {...ref}
              url={url}
              active={link?.isActive ?? false}
              openedText={openedText}
              phone={order.contactPhone}
              firstName={firstName}
              hasEmail={Boolean(order.contactEmail)}
              highlight={sp.share === "1"}
            />
          </div>
          <ShipmentForm
            {...ref}
            courierName={order.courierName ?? ""}
            trackingNumber={order.trackingNumber ?? ""}
          />

          <Card className="flex flex-col gap-2 p-5 text-sm">
            <h2 className="mb-1 text-[19px]">Customer</h2>
            <strong>{order.contactName}</strong>
            <span>{formatIndianMobile(order.contactPhone)}</span>
            {order.contactEmail && <span className="break-all">{order.contactEmail}</span>}
            {(order.city || order.pin) && (
              <span className="text-muted">{joinParts(order.city, order.pin)}</span>
            )}
            <span className="text-xs text-muted">
              WhatsApp updates:{" "}
              {order.whatsappOptIn || order.source !== "WEBSITE" ? "yes" : "not asked for"}
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2 print:hidden">
              <a
                href={`tel:${order.contactPhone}`}
                className={buttonClass({ variant: "line", size: "sm" })}
              >
                <Icon name="phone" size="s" />
                Call
              </a>
              <a
                href={whatsappLink(
                  order.contactPhone,
                  `Hello ${firstName}, this is Lakshmi Wood Carvings about your order ${order.orderNo}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "whatsapp", size: "sm" })}
              >
                <Icon name="whatsapp" size="s" />
                WhatsApp
              </a>
              {order.contactEmail && (
                <a
                  href={`mailto:${order.contactEmail}?subject=${encodeURIComponent(`Your order ${order.orderNo}`)}`}
                  className={buttonClass({ variant: "line", size: "sm" })}
                >
                  <Icon name="mail" size="s" />
                  Email
                </a>
              )}
            </div>
          </Card>

          <Card className="flex flex-col gap-2.5 p-5 print:hidden">
            <h2 className="text-[19px]">Activity</h2>
            {order.events.map((e) => (
              <div
                key={e.id}
                className="flex flex-col border-b border-line-soft pb-2 text-[13px] last:border-b-0"
              >
                <span>{e.message}</span>
                <span className="text-xs text-muted">
                  {formatShortDateTime(e.createdAt)}
                  {e.actorName && e.actorType === "STAFF" ? ` · ${e.actorName}` : ""}
                </span>
              </div>
            ))}
          </Card>
          {order.enquiry && (
            <Link
              href={`/admin/enquiries/${order.enquiry.refNo}`}
              className="text-[13px] font-semibold text-gold-text print:hidden"
            >
              Open enquiry {order.enquiry.refNo} →
            </Link>
          )}
        </aside>
      </PageBody>
    </>
  );
}
