import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { istTodayDate, startOfIstMonth } from "@/lib/work";

const NOT_AWAITING_PAYMENT: Prisma.OrderWhereInput = {
  paymentStatus: { notIn: ["PENDING", "FAILED"] },
};

const ATTENTION_LIMIT = 3;

export async function getDashboard(now = new Date()) {
  const today = istTodayDate(now);
  const monthStart = startOfIstMonth(now);
  const openWork: Prisma.WorkItemWhereInput = {
    status: { not: "COMPLETED" },
    order: { status: { not: "CANCELLED" } },
  };
  const overdueWork: Prisma.WorkItemWhereInput = { ...openWork, dueDate: { lt: today } };
  const paidUnallocated: Prisma.OrderWhereInput = {
    paymentStatus: "PAID",
    status: "CONFIRMED",
    workItems: { none: {} },
  };
  const recentlyCompleted: Prisma.WorkItemWhereInput = {
    status: "COMPLETED",
    completedAt: { gte: new Date(now.getTime() - 3 * 86_400_000) },
    order: { status: { in: ["CONFIRMED", "IN_PRODUCTION"] } },
  };

  const [
    statusCounts,
    newQuotes,
    pendingBuyers,
    paidMonth,
    overdueCount,
    newOrders,
    newOrderCount,
    paidOrders,
    paidOrderCount,
    quotes,
    buyers,
    completed,
    completedCount,
    overdue,
    newEnquiries,
    newEnquiryCount,
    employees,
    openByAssignee,
    recent,
  ] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.quoteRequest.count({ where: { status: "NEW" } }),
    prisma.wholesaleBuyer.count({ where: { status: "PENDING" } }),
    prisma.order.aggregate({
      where: { paymentStatus: "PAID", createdAt: { gte: monthStart } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.workItem.count({ where: overdueWork }),
    prisma.order.findMany({
      where: { status: "RECEIVED" },
      orderBy: { createdAt: "asc" },
      take: ATTENTION_LIMIT,
      select: { orderNo: true, title: true, createdAt: true, kind: true },
    }),
    prisma.order.count({ where: { status: "RECEIVED" } }),
    prisma.order.findMany({
      where: paidUnallocated,
      orderBy: { paidAt: "asc" },
      take: ATTENTION_LIMIT,
      select: {
        orderNo: true,
        title: true,
        payments: { where: { status: "PAID" }, take: 1, select: { method: true } },
      },
    }),
    prisma.order.count({ where: paidUnallocated }),
    prisma.quoteRequest.findMany({
      where: { status: "NEW" },
      orderBy: { sentAt: "asc" },
      take: ATTENTION_LIMIT,
      select: {
        quoteNo: true,
        sentAt: true,
        buyer: { select: { businessName: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.wholesaleBuyer.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: ATTENTION_LIMIT,
      select: { businessName: true, cityState: true, gstin: true, createdAt: true },
    }),
    prisma.workItem.findMany({
      where: recentlyCompleted,
      orderBy: { completedAt: "desc" },
      take: ATTENTION_LIMIT,
      select: {
        title: true,
        assignee: { select: { name: true } },
        order: { select: { orderNo: true } },
      },
    }),
    prisma.workItem.count({ where: recentlyCompleted }),
    prisma.workItem.findMany({
      where: overdueWork,
      orderBy: { dueDate: "asc" },
      take: ATTENTION_LIMIT,
      select: {
        title: true,
        dueDate: true,
        assignee: { select: { name: true } },
        order: { select: { orderNo: true } },
      },
    }),
    prisma.enquiry.findMany({
      where: { status: "NEW" },
      orderBy: { createdAt: "asc" },
      take: ATTENTION_LIMIT,
      select: { refNo: true, name: true, type: true, createdAt: true, productName: true },
    }),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.user.findMany({
      where: { role: "EMPLOYEE", status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, team: true },
    }),
    prisma.workItem.findMany({
      where: openWork,
      select: { assigneeId: true, dueDate: true },
    }),
    prisma.order.findMany({
      where: NOT_AWAITING_PAYMENT,
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        orderNo: true,
        contactName: true,
        status: true,
        paymentStatus: true,
        updatedAt: true,
        kind: true,
        items: { take: 1, orderBy: { sortOrder: "asc" }, select: { category: true } },
      },
    }),
  ]);

  const byStatus = Object.fromEntries(statusCounts.map((s) => [s.status, s._count]));
  const todayDay = today.getTime();
  const team = employees.map((e) => {
    const mine = openByAssignee.filter((w) => w.assigneeId === e.id);
    return {
      ...e,
      open: mine.length,
      overdue: mine.filter((w) => w.dueDate && w.dueDate.getTime() < todayDay).length,
      dueToday: mine.filter((w) => w.dueDate && w.dueDate.getTime() === todayDay).length,
    };
  });

  return {
    kpis: {
      received: byStatus.RECEIVED ?? 0,
      inProduction: byStatus.IN_PRODUCTION ?? 0,
      readyToShip: byStatus.READY_TO_SHIP ?? 0,
      overdueWork: overdueCount,
      newQuotes,
      pendingBuyers,
      paidMonthAmount: paidMonth._sum.total ?? 0,
      paidMonthCount: paidMonth._count,
    },
    attention: {
      newOrders: { items: newOrders, total: newOrderCount },
      paidOrders: { items: paidOrders, total: paidOrderCount },
      quotes: { items: quotes, total: newQuotes },
      buyers: { items: buyers, total: pendingBuyers },
      completed: { items: completed, total: completedCount },
      overdue: { items: overdue, total: overdueCount },
      enquiries: { items: newEnquiries, total: newEnquiryCount },
    },
    team,
    recent,
  };
}
