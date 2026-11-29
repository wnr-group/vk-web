import { describe, expect, it } from "vitest";
import { parseOrderFilters } from "@/lib/order-filters";
import { workItemSchema, workUpdateSchema } from "@/lib/validation/work";
import { dueInfo, initials, isDueOrLate, startOfIstWeek, workProgress } from "@/lib/work";

const now = new Date("2026-11-29T06:30:00Z");
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("due labels", () => {
  it("describes open jobs by their due date in India time", () => {
    expect(
      dueInfo({ dueDate: day("2026-11-29"), status: "IN_PROGRESS", completedAt: null }, now),
    ).toEqual({ text: "Due today", late: true });
    expect(
      dueInfo({ dueDate: day("2026-11-27"), status: "NOT_STARTED", completedAt: null }, now),
    ).toEqual({ text: "Overdue 2 days", late: true });
    expect(
      dueInfo({ dueDate: day("2026-11-28"), status: "NOT_STARTED", completedAt: null }, now),
    ).toEqual({ text: "Overdue 1 day", late: true });
    expect(
      dueInfo({ dueDate: day("2026-11-30"), status: "NOT_STARTED", completedAt: null }, now),
    ).toEqual({ text: "Due tomorrow", late: false });
    expect(
      dueInfo({ dueDate: day("2026-12-03"), status: "NOT_STARTED", completedAt: null }, now).text,
    ).toBe("Due 3 Dec");
    expect(dueInfo({ dueDate: null, status: "NOT_STARTED", completedAt: null }, now).text).toBe(
      "No due date",
    );
  });

  it("treats late evening in India as the next day", () => {
    const lateEvening = new Date("2026-11-29T19:00:00Z");
    expect(
      dueInfo({ dueDate: day("2026-11-30"), status: "IN_PROGRESS", completedAt: null }, lateEvening)
        .text,
    ).toBe("Due today");
  });

  it("shows completed jobs as done, never late", () => {
    expect(
      dueInfo(
        {
          dueDate: day("2026-11-20"),
          status: "COMPLETED",
          completedAt: new Date("2026-11-21T10:00:00Z"),
        },
        now,
      ),
    ).toEqual({ text: "Done 21 Nov", late: false });
    expect(isDueOrLate({ dueDate: day("2026-11-20"), status: "COMPLETED" }, now)).toBe(false);
    expect(isDueOrLate({ dueDate: day("2026-11-29"), status: "IN_PROGRESS" }, now)).toBe(true);
  });
});

describe("progress and helpers", () => {
  it("counts completed jobs", () => {
    expect(
      workProgress([
        { status: "COMPLETED" },
        { status: "IN_PROGRESS" },
        { status: "COMPLETED" },
        { status: "NOT_STARTED" },
      ]),
    ).toEqual({ done: 2, total: 4, percent: 50 });
    expect(workProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it("makes initials", () => {
    expect(initials("Murugan S")).toBe("MS");
    expect(initials("  selvi  ")).toBe("S");
  });

  it("starts the week on Monday in India time", () => {
    expect(startOfIstWeek(now).toISOString()).toBe("2026-11-22T18:30:00.000Z");
  });
});

describe("work forms", () => {
  it("needs a job name and an employee", () => {
    expect(
      workItemSchema.safeParse({
        title: "",
        assigneeId: "",
        priority: "NORMAL",
        dueDate: "",
        instructions: "",
      }).success,
    ).toBe(false);
    const ok = workItemSchema.parse({
      title: "Hand carving — shutters",
      assigneeId: "cm1234567890",
      priority: "HIGH",
      dueDate: "2026-12-02",
      instructions: "",
    });
    expect(ok.dueDate?.toISOString()).toBe("2026-12-02T00:00:00.000Z");
    expect(ok.instructions).toBeNull();
  });

  it("accepts up to 3 photos on an update", () => {
    const photos = (n: number) =>
      JSON.stringify(
        Array.from({ length: n }, (_, i) => ({
          key: `orders/0b9b1f0e-8a52-4d0e-9f7e-0c6c1d2e3f4${i}.jpg`,
          name: `${i}.jpg`,
        })),
      );
    expect(
      workUpdateSchema.safeParse({ status: "IN_PROGRESS", note: "", files: photos(3) }).success,
    ).toBe(true);
    expect(
      workUpdateSchema.safeParse({ status: "IN_PROGRESS", note: "", files: photos(4) }).success,
    ).toBe(false);
    expect(workUpdateSchema.safeParse({ status: "DONE", note: "", files: "[]" }).success).toBe(
      false,
    );
  });

  it("filters orders by assignee or unassigned only with safe values", () => {
    expect(parseOrderFilters({ assigned: "unassigned" }).assigned).toBe("unassigned");
    expect(parseOrderFilters({ assigned: "cm1abcdefghij" }).assigned).toBe("cm1abcdefghij");
    expect(parseOrderFilters({ assigned: "x'; drop" }).assigned).toBeUndefined();
  });
});
