"use client";

import type { WorkPriority, WorkStatus } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useActionState, useState, useTransition } from "react";
import {
  allocateWorkAction,
  removeWorkAction,
  updateWorkAction,
} from "@/app/admin/(panel)/orders/work-actions";
import { FormStatus } from "@/components/admin/form-status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { idle, type FormState } from "@/lib/forms";
import { keepValuesOnSubmit } from "@/lib/keep-values";
import {
  WORK_PRIORITIES,
  WORK_PRIORITY_LABELS,
  WORK_PRIORITY_TONE,
  WORK_STATUS_LABELS,
  WORK_STATUS_TONE,
} from "@/lib/work";

export type Employee = { id: string; name: string; teamLabel: string | null };

export type WorkRow = {
  id: string;
  title: string;
  instructions: string | null;
  assigneeId: string;
  assigneeName: string;
  priority: WorkPriority;
  dueDate: string;
  dueText: string;
  late: boolean;
  status: WorkStatus;
  lastNote: string | null;
  photos: { id: string; fileName: string; isImage: boolean }[];
};

type Ref = { orderId: string; orderNo: string };

function employeeLabel(e: Employee) {
  return e.teamLabel ? `${e.name} — ${e.teamLabel}` : e.name;
}

function JobFields({
  prefix,
  employees,
  row,
}: {
  prefix: string;
  employees: Employee[];
  row?: WorkRow;
}) {
  const assigneeMissing = row && !employees.some((e) => e.id === row.assigneeId);
  return (
    <>
      <Field id={`${prefix}-title`} label={row ? "Job" : "New job"} className="sm:col-span-2">
        <Input
          id={`${prefix}-title`}
          name="title"
          defaultValue={row?.title}
          placeholder="e.g. Hand carving — shutters"
          required
        />
      </Field>
      <Field id={`${prefix}-assignee`} label="Allocate to">
        <Select
          id={`${prefix}-assignee`}
          name="assigneeId"
          defaultValue={row?.assigneeId ?? ""}
          required
        >
          <option value="" disabled>
            Choose employee…
          </option>
          {assigneeMissing && <option value={row.assigneeId}>{row.assigneeName} (inactive)</option>}
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {employeeLabel(e)}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${prefix}-priority`} label="Priority">
        <Select id={`${prefix}-priority`} name="priority" defaultValue={row?.priority ?? "NORMAL"}>
          {WORK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {WORK_PRIORITY_LABELS[p]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${prefix}-due`} label="Due date">
        <Input id={`${prefix}-due`} name="dueDate" type="date" defaultValue={row?.dueDate} />
      </Field>
      <Field
        id={`${prefix}-instructions`}
        label="Instructions for the employee"
        className="sm:col-span-full"
      >
        <Textarea
          id={`${prefix}-instructions`}
          name="instructions"
          defaultValue={row?.instructions ?? ""}
          className="min-h-[70px]"
          placeholder="What to do, sizes, motifs, what not to do…"
        />
      </Field>
    </>
  );
}

function EditRow({
  orderNo,
  row,
  employees,
  onDone,
}: {
  orderNo: string;
  row: WorkRow;
  employees: Employee[];
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    updateWorkAction.bind(null, row.id, orderNo),
    idle,
  );
  const [removing, startRemove] = useTransition();
  const [removeState, setRemoveState] = useState<FormState>(idle);
  return (
    <tr>
      <td colSpan={7} className="border-b border-line-soft bg-[#FBF6EC] p-4">
        <form
          action={action}
          onSubmit={keepValuesOnSubmit(action)}
          className="grid gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] sm:items-end"
        >
          <JobFields prefix={`edit-${row.id}`} employees={employees} row={row} />
          <div className="flex flex-wrap items-center gap-2 sm:col-span-full">
            <SubmitButton variant="dark" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save job"}
            </SubmitButton>
            <Button variant="line" size="sm" onClick={onDone}>
              Close
            </Button>
            {row.status === "NOT_STARTED" && (
              <Button
                variant="danger"
                size="sm"
                className="ml-auto"
                disabled={removing}
                onClick={() => {
                  if (window.confirm(`Remove “${row.title}”?`))
                    startRemove(async () =>
                      setRemoveState(await removeWorkAction(row.id, orderNo)),
                    );
                }}
              >
                Remove job
              </Button>
            )}
            <FormStatus state={state} />
            <FormStatus state={removeState} />
          </div>
        </form>
      </td>
    </tr>
  );
}

export function WorkAllocation({
  orderId,
  orderNo,
  rows,
  employees,
  cancelled,
}: Ref & { rows: WorkRow[]; employees: Employee[]; cancelled: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    allocateWorkAction.bind(null, orderId, orderNo),
    idle,
  );
  const [editing, setEditing] = useState<string | null>(null);
  const done = rows.filter((r) => r.status === "COMPLETED").length;

  return (
    <Card id="work" className="scroll-mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-[19px]">Work allocation</h2>
          <span className="text-[13px] text-muted">
            Each job goes to one employee. They update its status from their phone.
          </span>
        </div>
        <span className="text-[13px]">
          <strong>
            {done} of {rows.length}
          </strong>{" "}
          completed
        </span>
      </div>

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {["Job", "Employee", "Priority", "Due", "Work status", "Last note"].map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="border-b border-line bg-sand px-4 py-3 text-left text-xs font-semibold tracking-[0.06em] whitespace-nowrap text-muted uppercase"
                  >
                    {h}
                  </th>
                ))}
                <th scope="col" className="border-b border-line bg-sand px-4 py-3 print:hidden">
                  <span className="sr-only">Edit</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.id}>
                  <tr>
                    <td className="border-b border-line-soft px-4 py-3 font-semibold">{r.title}</td>
                    <td className="border-b border-line-soft px-4 py-3">{r.assigneeName}</td>
                    <td className="border-b border-line-soft px-4 py-3">
                      <Chip tone={WORK_PRIORITY_TONE[r.priority]}>
                        {WORK_PRIORITY_LABELS[r.priority]}
                      </Chip>
                    </td>
                    <td
                      className={`border-b border-line-soft px-4 py-3 whitespace-nowrap ${r.late ? "font-semibold text-danger" : ""}`}
                    >
                      {r.dueText}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      <Chip tone={WORK_STATUS_TONE[r.status]}>{WORK_STATUS_LABELS[r.status]}</Chip>
                    </td>
                    <td className="max-w-[240px] border-b border-line-soft px-4 py-3 text-[13px] text-muted">
                      <span className="line-clamp-2">{r.lastNote ?? "—"}</span>
                      {r.photos.length > 0 && (
                        <span className="mt-1.5 flex flex-wrap gap-1.5">
                          {r.photos.slice(0, 4).map((p) =>
                            p.isImage ? (
                              <a
                                key={p.id}
                                href={`/api/files/${p.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Image
                                  src={`/api/files/${p.id}`}
                                  alt={p.fileName}
                                  width={40}
                                  height={40}
                                  unoptimized
                                  className="size-10 rounded-md object-cover"
                                />
                              </a>
                            ) : (
                              <a
                                key={p.id}
                                href={`/api/files/${p.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-gold-text"
                              >
                                {p.fileName}
                              </a>
                            ),
                          )}
                        </span>
                      )}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3 text-right print:hidden">
                      <Button
                        variant="text"
                        size="sm"
                        onClick={() => setEditing(editing === r.id ? null : r.id)}
                        aria-expanded={editing === r.id}
                      >
                        Edit<span className="sr-only"> {r.title}</span>
                      </Button>
                    </td>
                  </tr>
                  {editing === r.id && (
                    <EditRow
                      orderNo={orderNo}
                      row={r}
                      employees={employees}
                      onDone={() => setEditing(null)}
                    />
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cancelled ? (
        <p className="px-5 py-4 text-[13px] text-muted">
          This order is cancelled — reopen it to allocate work.
        </p>
      ) : employees.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-muted">
          No active employees yet.{" "}
          <Link href="/admin/employees" className="text-gold-text">
            Add an employee
          </Link>{" "}
          to allocate work.
        </p>
      ) : (
        <form
          action={action}
          className="grid gap-2.5 border-t border-line bg-[#FBF6EC] px-5 py-4 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] sm:items-end print:hidden"
        >
          <JobFields
            key={state.status === "success" ? state.at : "new"}
            prefix="aw"
            employees={employees}
          />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-full">
            <SubmitButton variant="dark" disabled={pending}>
              {pending ? "Allocating…" : "Allocate"}
            </SubmitButton>
            <FormStatus state={state} />
          </div>
        </form>
      )}
    </Card>
  );
}
