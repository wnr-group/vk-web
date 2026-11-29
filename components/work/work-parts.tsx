import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { formatShortDateTime } from "@/lib/dates";
import { formatSize, joinParts } from "@/lib/orders";
import type { MyWorkItem } from "@/lib/services/work";
import {
  dueInfo,
  WORK_PRIORITY_LABELS,
  WORK_STATUS_BAR,
  WORK_STATUS_LABELS,
  WORK_STATUS_TONE,
} from "@/lib/work";

type FileLink = { id: string; fileName: string; contentType: string };

function FileTile({ file, height }: { file: FileLink; height: string }) {
  return (
    <a
      href={`/api/files/${file.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block text-espresso no-underline"
    >
      {file.contentType.startsWith("image/") ? (
        <Image
          src={`/api/files/${file.id}`}
          alt={file.fileName}
          width={240}
          height={120}
          unoptimized
          className={clsx("w-full rounded-[10px] object-cover", height)}
        />
      ) : (
        <span
          className={clsx(
            "flex w-full flex-col items-center justify-center gap-1.5 rounded-[10px] border border-line bg-white px-2 text-center text-xs font-semibold",
            height,
          )}
        >
          <span className="rounded bg-[#9A3324] px-1.5 py-0.5 text-[11px] font-bold text-white">
            PDF
          </span>
          <span className="max-w-full truncate">{file.fileName}</span>
        </span>
      )}
    </a>
  );
}

export function WorkHeading({
  item,
  size = "phone",
}: {
  item: MyWorkItem;
  size?: "phone" | "desktop";
}) {
  const due = dueInfo(item);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {item.priority === "HIGH" && <Chip tone="bad">High priority</Chip>}
        <Chip tone="mute">{item.order.orderNo}</Chip>
      </div>
      <h1 className={size === "phone" ? "text-2xl leading-tight" : "text-[26px] leading-tight"}>
        {item.title}
      </h1>
      <span
        className={clsx(
          "flex items-center gap-1.5 text-sm font-semibold",
          due.late ? "text-danger" : "text-espresso",
        )}
      >
        <Icon name="calendar" size="s" />
        {due.text}
        {size === "desktop" && item.allocatedBy && (
          <span className="font-normal text-muted">
            {" "}
            · allotted by {item.allocatedBy.name} on {formatShortDateTime(item.createdAt)}
          </span>
        )}
      </span>
    </div>
  );
}

export function WorkInstructions({
  item,
  size = "phone",
}: {
  item: MyWorkItem;
  size?: "phone" | "desktop";
}) {
  const product = item.order.items[0];
  const rows: [string, string | null][] = [
    ["Item", item.order.title],
    ["Size", product ? formatSize(product) : null],
    ["Wood", product ? joinParts(product.wood, product.finish) : null],
    [
      "Allotted by",
      size === "phone" && item.allocatedBy
        ? `${item.allocatedBy.name} · ${formatShortDateTime(item.createdAt)}`
        : null,
    ],
  ];
  return (
    <div className="flex flex-col gap-3">
      <h2 className={clsx("font-sans font-bold", size === "phone" ? "text-base" : "text-[17px]")}>
        Instructions from admin
      </h2>
      <p className="text-[15px] whitespace-pre-line">
        {item.instructions || "No extra instructions — follow the order details and drawings."}
      </p>
      <dl className="m-0 grid grid-cols-[96px_1fr] gap-x-2.5 gap-y-1.5 text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="m-0">{v}</dd>
            </div>
          ))}
      </dl>
      {item.order.attachments.length > 0 && (
        <>
          {size === "desktop" && (
            <span className="mt-1 text-[13px] font-semibold">Attachments</span>
          )}
          <div className="grid grid-cols-2 gap-2">
            {item.order.attachments.map((a) => (
              <FileTile key={a.id} file={a} height={size === "phone" ? "h-[110px]" : "h-[120px]"} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function WorkHistory({
  item,
  staffId,
  compact = false,
}: {
  item: MyWorkItem;
  staffId: string;
  compact?: boolean;
}) {
  if (compact)
    return (
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px]">
        {item.updates.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-2">
            <Chip tone={WORK_STATUS_TONE[u.status]}>{WORK_STATUS_LABELS[u.status]}</Chip>
            {u.note && <span>{u.note}</span>}
            <span className="text-muted">
              · {u.authorId === staffId ? "" : `${u.authorName} · `}
              {formatShortDateTime(u.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    );
  return (
    <div className="flex flex-col gap-2.5">
      {item.updates.map((u) => (
        <div
          key={u.id}
          className="flex gap-2.5 border-b border-line-soft py-2 text-sm last:border-b-0"
        >
          <Chip tone={WORK_STATUS_TONE[u.status]} className="shrink-0 self-start">
            {WORK_STATUS_LABELS[u.status]}
          </Chip>
          <div className="flex min-w-0 flex-col gap-1">
            {u.note && <span className="whitespace-pre-line">{u.note}</span>}
            {u.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {u.attachments.map((a) => (
                  <div key={a.id} className="w-16">
                    <FileTile file={a} height="h-16" />
                  </div>
                ))}
              </div>
            )}
            <span className="text-xs text-muted">
              {u.authorId === staffId ? "You" : u.authorName} · {formatShortDateTime(u.createdAt)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export type WorkCardItem = {
  id: string;
  title: string;
  status: MyWorkItem["status"];
  priority: MyWorkItem["priority"];
  dueDate: Date | null;
  completedAt: Date | null;
  order: { orderNo: string; title: string };
};

export function WorkCard({
  item,
  href,
  selected,
  variant,
}: {
  item: WorkCardItem;
  href: string;
  selected?: boolean;
  variant: "phone" | "desktop";
}) {
  const due = dueInfo(item);
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      scroll={variant === "phone"}
      className={clsx(
        "flex flex-col gap-2 border-l-4 text-espresso no-underline",
        WORK_STATUS_BAR[item.status],
        variant === "phone"
          ? "rounded-xl border border-line bg-card p-4"
          : "border-b border-b-line-soft px-4 py-3.5",
        variant === "desktop" && (selected ? "bg-highlight" : "bg-card hover:bg-sand"),
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span
          className={clsx(
            "leading-snug font-bold",
            variant === "phone" ? "text-base" : "text-[15px]",
          )}
        >
          {item.title}
        </span>
        <Chip tone={WORK_STATUS_TONE[item.status]} className="shrink-0">
          {WORK_STATUS_LABELS[item.status]}
        </Chip>
      </span>
      <span className="text-[13px] text-muted">
        {item.order.orderNo} · {item.order.title}
      </span>
      <span className="flex items-center justify-between text-[13px]">
        <span
          className={clsx(
            "flex items-center gap-1.5 font-semibold",
            due.late ? "text-danger" : item.status === "COMPLETED" ? "text-success" : "",
          )}
        >
          <Icon name="calendar" size="s" />
          {due.text}
        </span>
        {item.priority === "HIGH" && <Chip tone="bad">{WORK_PRIORITY_LABELS.HIGH} priority</Chip>}
      </span>
    </Link>
  );
}
