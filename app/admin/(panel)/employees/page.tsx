import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { EditEmployeePanel, AddEmployeePanel } from "@/components/admin/employee-forms";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Table, Td, Th } from "@/components/ui/table";
import { generateTempPassword } from "@/lib/auth/password";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatRelative } from "@/lib/dates";
import { formatIndianMobile } from "@/lib/phone";
import { siteOrigin } from "@/lib/security/request";
import { listStaff } from "@/lib/services/staff";
import { workCountsByEmployee } from "@/lib/services/work";
import { ROLE_LABELS, TEAM_LABELS } from "@/lib/validation/staff";
import { toggleStatus } from "./actions";

export const instant = false;

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage({ searchParams }: PageProps<"/admin/employees">) {
  const admin = await requireAdminPage();
  const sp = await searchParams;
  const [staff, origin, counts] = await Promise.all([
    listStaff(),
    siteOrigin(),
    workCountsByEmployee(),
  ]);
  const editing = typeof sp.edit === "string" ? staff.find((s) => s.id === sp.edit) : undefined;
  const adding = sp.add === "1";
  const loginUrl = `${origin}/staff/login`;

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Each employee has their own login and sees only their allotted work"
        actions={
          <Link href="/admin/employees?add=1" className={buttonClass({ size: "sm" })}>
            + Add employee
          </Link>
        }
      />
      <PageBody className="lg:flex-row lg:items-start">
        <div className="min-w-0 flex-[999_1_560px]">
          {sp.error === "last-admin" && (
            <p
              role="alert"
              className="mb-3 rounded-[10px] border border-danger-line bg-chip-bad px-4 py-3 text-sm text-danger"
            >
              There must always be at least one active admin. Make someone else an admin first.
            </p>
          )}
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Skill / team</Th>
                <Th>Login</Th>
                <Th>Open jobs</Th>
                <Th>Done (30 d)</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => {
                const initials = s.name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                const active = s.status === "ACTIVE";
                const open = counts.open.get(s.id) ?? 0;
                return (
                  <tr key={s.id} className={editing?.id === s.id ? "bg-highlight" : undefined}>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-chip-gold text-xs font-bold text-chip-gold-fg">
                          {initials}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-semibold">
                            {s.name}{" "}
                            {s.role === "ADMIN" && <Chip tone="gold">{ROLE_LABELS.ADMIN}</Chip>}
                          </span>
                          <span className="text-xs text-muted">{formatIndianMobile(s.phone)}</span>
                        </div>
                      </div>
                    </Td>
                    <Td>{s.team ? TEAM_LABELS[s.team] : "—"}</Td>
                    <Td>
                      <span className="font-mono text-[13px] text-muted">{s.staffCode}</span>
                      <div className="text-xs text-muted">
                        Last login{" "}
                        {s.lastLoginAt
                          ? formatRelative(s.lastLoginAt)
                          : s.mustChangePassword
                            ? "not yet"
                            : "—"}
                      </div>
                    </Td>
                    <Td>
                      <Link
                        href={`/admin/works?employee=${s.id}`}
                        className="font-semibold text-espresso"
                      >
                        {open}
                      </Link>
                      {!active && open > 0 && (
                        <span className="block text-xs text-danger">reassign</span>
                      )}
                    </Td>
                    <Td>{counts.done.get(s.id) ?? 0}</Td>
                    <Td>
                      <Chip tone={active ? "ok" : "bad"}>{active ? "Active" : "Deactivated"}</Chip>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Link
                        href={`/admin/employees?edit=${s.id}`}
                        className={buttonClass({ variant: "text", size: "sm" })}
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/admin/employees?edit=${s.id}#reset`}
                        className={buttonClass({ variant: "text", size: "sm" })}
                      >
                        Reset password
                      </Link>
                      {s.id !== admin.id && (
                        <form action={toggleStatus.bind(null, s.id, !active)} className="inline">
                          {active ? (
                            <ConfirmSubmit
                              message={
                                open > 0
                                  ? `Deactivate ${s.name}? They are logged out now. Their ${open} open ${open === 1 ? "job stays" : "jobs stay"} with them until you reassign ${open === 1 ? "it" : "them"}.`
                                  : `Deactivate ${s.name}? They are logged out now and can't log in.`
                              }
                              className={buttonClass(
                                { variant: "text", size: "sm" },
                                "text-danger!",
                              )}
                            >
                              Deactivate
                            </ConfirmSubmit>
                          ) : (
                            <button
                              type="submit"
                              className={buttonClass({ variant: "text", size: "sm" })}
                            >
                              Activate
                            </button>
                          )}
                        </form>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <p className="mt-3 text-xs text-muted">
            Open jobs count work not yet completed; click a number to see that employee on the works
            board. Deactivated staff are logged out immediately and can&apos;t log in.
          </p>
        </div>
        {(adding || editing) && (
          <div className="min-w-0 flex-[1_1_340px] lg:max-w-[380px]">
            {editing ? (
              <EditEmployeePanel key={editing.id} staff={editing} loginUrl={loginUrl} />
            ) : (
              <AddEmployeePanel loginUrl={loginUrl} initialPassword={generateTempPassword()} />
            )}
          </div>
        )}
      </PageBody>
    </>
  );
}
