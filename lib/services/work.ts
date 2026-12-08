import "server-only";
import type { Prisma, WorkStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { workCompletedToVk } from "@/lib/emails/templates";
import { WORK_STATUS_LABELS, startOfIstWeek, isDueOrLate } from "@/lib/work";
import type { WorkItemInput, WorkUpdateInput } from "@/lib/validation/work";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { adminNotifyEmails, sendEmail } from "./mailer";
import { verifyOrderFiles } from "./order-files";
import { auditActor, eventData, OrderActionError, type OrderActor } from "./order-shared";

const OPEN_ORDER: Prisma.WorkItemWhereInput = { order: { status: { not: "CANCELLED" } } };

async function lockOpenOrder(tx: Prisma.TransactionClient, orderId: string) {
  const open = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM orders WHERE id = ${orderId} AND status <> 'CANCELLED' FOR SHARE`;
  if (!open.length)
    throw new OrderActionError("This order is missing or cancelled. Refresh before changing its work.");
}

export async function listActiveEmployees() {
  return prisma.user.findMany({
    where: { role: "EMPLOYEE", status: "ACTIVE" },
    select: { id: true, name: true, team: true },
    orderBy: { name: "asc" },
  });
}

export async function listWorkFilterEmployees() {
  const rows = await prisma.user.findMany({
    where: {
      OR: [{ role: "EMPLOYEE", status: "ACTIVE" }, { assignedWork: { some: OPEN_ORDER } }],
    },
    select: { id: true, name: true, status: true },
    orderBy: { name: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.status === "ACTIVE" ? r.name : `${r.name} (inactive)`,
  }));
}

async function activeEmployee(id: string) {
  const employee = await prisma.user.findFirst({
    where: { id, role: "EMPLOYEE", status: "ACTIVE" },
    select: { id: true, name: true },
  });
  if (!employee) throw new OrderActionError("Choose an active employee.");
  return employee;
}

export async function listOrderWork(orderId: string) {
  return prisma.workItem.findMany({
    where: { orderId },
    include: {
      assignee: { select: { id: true, name: true, team: true } },
      updates: {
        where: { note: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { note: true },
      },
      attachments: {
        orderBy: { createdAt: "desc" },
        select: { id: true, fileName: true, contentType: true },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function allocateWork(orderId: string, input: WorkItemInput, actor: OrderActor) {
  const employee = await activeEmployee(input.assigneeId);
  await prisma.$transaction(async (tx) => {
    await lockOpenOrder(tx, orderId);
    const sortOrder = await tx.workItem.count({ where: { orderId } });
    const item = await tx.workItem.create({
      data: { ...input, orderId, sortOrder, allocatedById: actor.id ?? null },
    });
    await tx.workUpdate.create({
      data: {
        workItemId: item.id,
        status: "NOT_STARTED",
        note: "Work allotted",
        authorId: actor.id ?? null,
        authorName: actor.name ?? "VK",
      },
    });
    await tx.orderEvent.create({
      data: eventData(
        orderId,
        "WORK_ALLOCATED",
        `Allocated “${input.title}” to ${employee.name}`,
        actor,
      ),
    });
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "work",
        entityId: item.id,
        action: "allocated",
        after: { ...input, dueDate: input.dueDate?.toISOString() ?? null },
      },
      tx,
    );
  });
}

function workSnapshot(
  w: Pick<WorkItemInput, "title" | "assigneeId" | "priority" | "instructions"> & {
    dueDate?: Date | null;
  },
) {
  return {
    title: w.title,
    assigneeId: w.assigneeId,
    priority: w.priority,
    dueDate: w.dueDate?.toISOString() ?? null,
    instructions: w.instructions,
  };
}

export async function updateWorkItem(id: string, input: WorkItemInput, actor: OrderActor) {
  const item = await prisma.workItem.findUnique({
    where: { id },
    include: { assignee: { select: { name: true } }, order: { select: { status: true } } },
  });
  if (!item) throw new OrderActionError("This job no longer exists.");
  if (item.order.status === "CANCELLED")
    throw new OrderActionError("This order is cancelled. Reopen it before changing its work.");
  const employee =
    item.assigneeId === input.assigneeId
      ? { name: item.assignee.name }
      : await activeEmployee(input.assigneeId);
  await prisma.$transaction(async (tx) => {
    await lockOpenOrder(tx, item.orderId);
    const changed = await tx.workItem.updateMany({
      where: { id, updatedAt: item.updatedAt },
      data: input,
    });
    if (!changed.count) throw new OrderActionError("This job changed. Refresh before updating it.");
    const message =
      item.assigneeId !== input.assigneeId
        ? `Reassigned “${input.title}” from ${item.assignee.name} to ${employee.name}`
        : `Updated job “${input.title}”`;
    await tx.orderEvent.create({ data: eventData(item.orderId, "WORK_ALLOCATED", message, actor) });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "work",
        entityId: id,
        action: "updated",
        before: workSnapshot(item),
        after: workSnapshot(input),
      },
      tx,
    );
  });
}

export async function removeWorkItem(id: string, actor: OrderActor) {
  const item = await prisma.workItem.findUnique({
    where: { id },
    include: { assignee: { select: { name: true } }, order: { select: { status: true } } },
  });
  if (!item) return;
  if (item.order.status === "CANCELLED")
    throw new OrderActionError("This order is cancelled. Reopen it before changing its work.");
  if (item.status !== "NOT_STARTED")
    throw new OrderActionError("Only jobs that haven't started can be removed.");
  await prisma.$transaction(async (tx) => {
    await lockOpenOrder(tx, item.orderId);
    const allotted = await tx.workUpdate.findFirst({
      where: { workItemId: id },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    const removed = await tx.workItem.deleteMany({
      where: {
        id,
        updatedAt: item.updatedAt,
        status: "NOT_STARTED",
        startedAt: null,
        updates: { none: allotted ? { id: { not: allotted.id } } : {} },
        attachments: { none: {} },
      },
    });
    if (removed.count === 0)
      throw new OrderActionError(
        "The employee has already started or updated this job, so it can't be removed. Reassign it instead.",
      );
    await tx.orderEvent.create({
      data: eventData(
        item.orderId,
        "WORK_REMOVED",
        `Removed job “${item.title}” (was ${item.assignee.name})`,
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "work",
        entityId: id,
        action: "removed",
        before: { orderId: item.orderId, ...workSnapshot(item) },
      },
      tx,
    );
  });
}

export type WorkBoardFilters = { employee?: string };

export async function listAllWork(filters: WorkBoardFilters) {
  const where: Prisma.WorkItemWhereInput = {
    AND: [OPEN_ORDER, filters.employee ? { assigneeId: filters.employee } : {}],
  };
  const [items, counts] = await Promise.all([
    prisma.workItem.findMany({
      where,
      include: {
        order: { select: { orderNo: true, title: true } },
        assignee: { select: { name: true } },
      },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    prisma.workItem.groupBy({ by: ["status"], where, _count: true }),
  ]);
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<
    Record<WorkStatus, number>
  >;
  return { items, byStatus };
}

export type MyWorkTab = "pending" | "completed";
export type MyWorkSort = "due" | "priority";

const PRIORITY_RANK = { HIGH: 0, NORMAL: 1, LOW: 2 } as const;

export async function listMyWork(
  staffId: string,
  { tab, q, sort }: { tab: MyWorkTab; q?: string; sort: MyWorkSort },
) {
  const query = q?.trim();
  const base: Prisma.WorkItemWhereInput = { AND: [OPEN_ORDER, { assigneeId: staffId }] };
  const search: Prisma.WorkItemWhereInput = query
    ? {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { order: { orderNo: { contains: query, mode: "insensitive" } } },
        ],
      }
    : {};
  const tabWhere: Prisma.WorkItemWhereInput =
    tab === "completed"
      ? { status: "COMPLETED" }
      : { status: { in: ["NOT_STARTED", "IN_PROGRESS"] } };
  const [items, tabCounts, all, doneThisWeek] = await Promise.all([
    prisma.workItem.findMany({
      where: { AND: [base, search, tabWhere] },
      include: { order: { select: { orderNo: true, title: true } } },
      orderBy:
        tab === "completed"
          ? [{ completedAt: "desc" }]
          : [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    prisma.workItem.groupBy({ by: ["status"], where: { AND: [base, search] }, _count: true }),
    prisma.workItem.findMany({
      where: { AND: [base, { status: { not: "COMPLETED" } }] },
      select: { status: true, dueDate: true },
    }),
    prisma.workItem.count({
      where: { AND: [base, { status: "COMPLETED", completedAt: { gte: startOfIstWeek() } }] },
    }),
  ]);
  const counts = Object.fromEntries(tabCounts.map((c) => [c.status, c._count])) as Partial<
    Record<WorkStatus, number>
  >;
  const sorted =
    sort === "priority" && tab === "pending"
      ? [...items].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
      : items;
  return {
    items: sorted,
    pendingCount: (counts.NOT_STARTED ?? 0) + (counts.IN_PROGRESS ?? 0),
    completedCount: counts.COMPLETED ?? 0,
    stats: {
      notStarted: all.filter((i) => i.status === "NOT_STARTED").length,
      inProgress: all.filter((i) => i.status === "IN_PROGRESS").length,
      dueOrLate: all.filter((i) => isDueOrLate(i)).length,
      doneThisWeek,
    },
  };
}

export async function getMyWorkItem(id: string, staffId: string) {
  return prisma.workItem.findFirst({
    where: { AND: [OPEN_ORDER, { id, assigneeId: staffId }] },
    include: {
      order: {
        select: {
          orderNo: true,
          title: true,
          status: true,
          items: { orderBy: { sortOrder: "asc" }, take: 1 },
          attachments: { where: { visibleToEmployee: true }, orderBy: { createdAt: "asc" } },
        },
      },
      allocatedBy: { select: { name: true } },
      updates: {
        orderBy: { createdAt: "desc" },
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      },
    },
  });
}

export type MyWorkItem = NonNullable<Awaited<ReturnType<typeof getMyWorkItem>>>;

export async function saveWorkUpdate(
  id: string,
  staff: { id: string; name: string },
  input: WorkUpdateInput,
  origin: string,
) {
  const item = await prisma.workItem.findFirst({
    where: { id, assigneeId: staff.id },
    include: { order: { select: { id: true, orderNo: true, status: true } } },
  });
  if (!item) throw new OrderActionError("This job is not allotted to you.");
  if (item.order.status === "CANCELLED")
    throw new OrderActionError("This order was cancelled. Ask your admin.");
  const statusChanged = item.status !== input.status;
  if (!statusChanged && !input.note && input.files.length === 0)
    throw new OrderActionError("Change the status, write a note or add a photo.");
  const files = await verifyOrderFiles(input.files);
  const now = new Date();
  const actor: OrderActor = { type: "STAFF", id: staff.id, name: staff.name };
  const firstCompletion = await prisma.$transaction(async (tx) => {
    await lockOpenOrder(tx, item.order.id);
    const changed = await tx.workItem.updateMany({
      where: { id, assigneeId: staff.id, updatedAt: item.updatedAt, status: item.status },
      data: {
        status: input.status,
        startedAt: input.status === "NOT_STARTED" ? null : !item.startedAt ? now : undefined,
        completedAt: input.status === "COMPLETED" ? (item.completedAt ?? now) : null,
      },
    });
    if (!changed.count) throw new OrderActionError("This job changed. Refresh before updating it.");
    const completingFirstTime =
      statusChanged && input.status === "COMPLETED" &&
      (await tx.workUpdate.count({ where: { workItemId: id, status: "COMPLETED" } })) === 0;
    const update = await tx.workUpdate.create({
      data: {
        workItemId: id,
        status: input.status,
        note: input.note,
        authorId: staff.id,
        authorName: staff.name,
      },
    });
    if (files.length) {
      await tx.attachment.createMany({
        data: files.map((f) => ({
          ...f,
          workItemId: id,
          workUpdateId: update.id,
          uploadedByType: "STAFF" as const,
          uploadedById: staff.id,
        })),
      });
    }
    const message = !statusChanged
      ? `${staff.name} added a ${files.length ? "photo" : "note"} on “${item.title}”`
      : input.status === "COMPLETED"
        ? `${staff.name} completed “${item.title}”`
        : `${staff.name} set “${item.title}” to ${WORK_STATUS_LABELS[input.status]}`;
    await tx.orderEvent.create({ data: eventData(item.order.id, "WORK_UPDATED", message, actor) });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "work",
        entityId: id,
        action: statusChanged ? "status" : "progress",
        before: { status: item.status },
        after: {
          status: input.status,
          note: input.note,
          updateId: update.id,
          photos: files.map((f) => f.fileName),
        },
      },
      tx,
    );
    return completingFirstTime;
  });

  if (firstCompletion)
    await afterCommit("work completed email", async () =>
      sendEmail({
        to: await adminNotifyEmails(),
        email: workCompletedToVk({
          employee: staff.name,
          title: item.title,
          orderNo: item.order.orderNo,
          note: input.note,
          adminUrl: `${origin}/admin/orders/${item.order.orderNo}`,
        }),
        template: "work-completed",
        related: { type: "order", id: item.order.id },
      }),
    );
  return { status: input.status };
}

export async function canEmployeeSeeAttachment(
  staffId: string,
  attachment: { orderId: string | null; workItemId: string | null; visibleToEmployee: boolean },
) {
  if (attachment.workItemId) {
    return (
      (await prisma.workItem.count({
        where: { AND: [OPEN_ORDER, { id: attachment.workItemId, assigneeId: staffId }] },
      })) > 0
    );
  }
  if (attachment.orderId && attachment.visibleToEmployee) {
    return (
      (await prisma.workItem.count({
        where: { AND: [OPEN_ORDER, { orderId: attachment.orderId, assigneeId: staffId }] },
      })) > 0
    );
  }
  return false;
}

export async function workCountsByEmployee(now = new Date()) {
  const [open, done] = await Promise.all([
    prisma.workItem.groupBy({
      by: ["assigneeId"],
      where: { status: { not: "COMPLETED" }, order: { status: { not: "CANCELLED" } } },
      _count: true,
    }),
    prisma.workItem.groupBy({
      by: ["assigneeId"],
      where: {
        status: "COMPLETED",
        order: { status: { not: "CANCELLED" } },
        completedAt: { gte: new Date(now.getTime() - 30 * 86_400_000) },
      },
      _count: true,
    }),
  ]);
  return {
    open: new Map(open.map((g) => [g.assigneeId, g._count])),
    done: new Map(done.map((g) => [g.assigneeId, g._count])),
  };
}
