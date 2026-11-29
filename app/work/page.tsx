import Link from "next/link";
import { staffLogout } from "@/app/staff/actions";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { WorkUpdateForm } from "@/components/work/work-update-form";
import { WorkCard, WorkHeading, WorkHistory, WorkInstructions } from "@/components/work/work-parts";
import { requireStaffPage } from "@/lib/auth/staff";
import { getMyWorkItem, listMyWork, type MyWorkSort, type MyWorkTab } from "@/lib/services/work";
import { TEAM_LABELS } from "@/lib/validation/staff";
import { initials, WORK_STATUS_LABELS, WORK_STATUS_TONE } from "@/lib/work";

export const instant = false;

export default async function WorkPage({ searchParams }: PageProps<"/work">) {
  const staff = await requireStaffPage();
  const sp = await searchParams;
  const tab: MyWorkTab = sp.tab === "completed" ? "completed" : "pending";
  const sort: MyWorkSort = sp.sort === "priority" ? "priority" : "due";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const work = await listMyWork(staff.id, { tab, q, sort });
  const jobId = typeof sp.job === "string" ? sp.job : work.items[0]?.id;
  const selected = jobId ? await getMyWorkItem(jobId, staff.id) : null;

  const query = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = {
      tab: tab === "completed" ? "completed" : undefined,
      q: q || undefined,
      sort: sort === "priority" ? "priority" : undefined,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/work?${s}` : "/work";
  };
  const team = staff.team ? TEAM_LABELS[staff.team] : staff.role === "ADMIN" ? "Admin" : "VK team";
  const emptyText = q
    ? "No jobs match your search."
    : tab === "completed"
      ? "No completed jobs yet."
      : "No pending jobs. Well done!";

  return (
    <>
      <div className="flex flex-col lg:hidden">
        <header className="flex flex-col gap-4 bg-espresso px-4 pt-4 pb-5 text-on-dark-strong">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-full bg-gold font-bold text-espresso">
                {initials(staff.name)}
              </span>
              <div className="flex flex-col">
                <span className="font-bold">Hi, {staff.name.split(" ")[0]}</span>
                <span className="text-xs text-on-dark-muted">{team}</span>
              </div>
            </div>
            <form action={staffLogout}>
              <button
                type="submit"
                aria-label="Log out"
                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border-0 bg-transparent px-2.5 text-on-dark"
              >
                <Icon name="logout" />
              </button>
            </form>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat value={work.stats.notStarted} label="Not started" />
            <Stat value={work.stats.inProgress} label="In progress" tone="text-[#F2C76B]" />
            <Stat value={work.stats.doneThisWeek} label="Done this week" tone="text-[#8FC79B]" />
          </div>
        </header>

        <nav
          aria-label="Work list"
          className="sticky top-0 z-10 grid grid-cols-2 border-b border-line bg-card"
        >
          <TabLink href={query({ tab: undefined })} active={tab === "pending"}>
            Pending ({work.pendingCount})
          </TabLink>
          <TabLink href={query({ tab: "completed" })} active={tab === "completed"}>
            Completed ({work.completedCount})
          </TabLink>
        </nav>

        <main className="flex flex-col gap-3 p-4">
          {work.items.map((w) => (
            <WorkCard key={w.id} item={w} href={`/work/${w.id}`} variant="phone" />
          ))}
          {work.items.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">{emptyText}</p>
          )}
          <p className="p-2 text-center text-[13px] text-muted">
            Only work allotted to you is shown here.
          </p>
          {staff.role === "ADMIN" && (
            <ButtonLink href="/admin" variant="line">
              Go to the admin panel
            </ButtonLink>
          )}
        </main>
      </div>

      <main className="mx-auto hidden w-full max-w-[1360px] flex-col gap-5 p-6 lg:flex">
        <section aria-label="Summary" className="grid grid-cols-4 gap-3">
          <DesktopStat
            label="Not started"
            value={work.stats.notStarted}
            chip={<Chip tone="mute">Not Started</Chip>}
          />
          <DesktopStat
            label="In progress"
            value={work.stats.inProgress}
            chip={<Chip tone="warn">In Progress</Chip>}
          />
          <DesktopStat
            label="Due today or late"
            value={work.stats.dueOrLate}
            chip={<Chip tone="bad">Needs attention</Chip>}
          />
          <DesktopStat
            label="Completed this week"
            value={work.stats.doneThisWeek}
            chip={<Chip tone="ok">Completed</Chip>}
          />
        </section>

        <div className="flex items-start gap-5">
          <Card className="w-[420px] shrink-0 overflow-hidden">
            <nav aria-label="Work list tabs" className="flex border-b border-line px-4">
              <DesktopTab href={query({ tab: undefined })} active={tab === "pending"}>
                Pending ({work.pendingCount})
              </DesktopTab>
              <DesktopTab href={query({ tab: "completed" })} active={tab === "completed"}>
                Completed ({work.completedCount})
              </DesktopTab>
            </nav>
            <form action="/work" className="flex gap-2 border-b border-line-soft px-4 py-3">
              {tab === "completed" && <input type="hidden" name="tab" value="completed" />}
              <input
                name="q"
                type="search"
                defaultValue={q}
                aria-label="Search my works"
                placeholder="Search order no. or job"
                className="block min-h-[38px] w-full rounded-lg border border-input-line bg-white px-3 text-sm outline-none focus-visible:border-gold"
              />
              <select
                name="sort"
                defaultValue={sort}
                aria-label="Sort"
                className="min-h-[38px] rounded-lg border border-input-line bg-white px-2 text-sm"
              >
                <option value="due">Due date</option>
                <option value="priority">Priority</option>
              </select>
              <button
                type="submit"
                className="min-h-[38px] cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold"
              >
                Go
              </button>
            </form>
            {work.items.map((w) => (
              <WorkCard
                key={w.id}
                item={w}
                href={query({ job: w.id })}
                selected={w.id === selected?.id}
                variant="desktop"
              />
            ))}
            {work.items.length === 0 && (
              <p className="p-6 text-center text-sm text-muted">{emptyText}</p>
            )}
          </Card>

          <Card className="min-w-0 flex-1">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-6 py-5">
                  <WorkHeading item={selected} size="desktop" />
                  <Chip tone={WORK_STATUS_TONE[selected.status]} className="text-[13px]">
                    {WORK_STATUS_LABELS[selected.status]}
                  </Chip>
                </div>
                <div className="grid grid-cols-2 gap-6 px-6 py-5">
                  <WorkInstructions item={selected} size="desktop" />
                  <div className="flex flex-col gap-4">
                    <WorkUpdateForm
                      key={selected.id}
                      workId={selected.id}
                      status={selected.status}
                      layout="desktop"
                    />
                    <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
                      <span className="text-[13px] font-semibold">History</span>
                      <WorkHistory item={selected} staffId={staff.id} compact />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="p-10 text-center text-muted">
                Choose a job on the left to see its details.
              </p>
            )}
          </Card>
        </div>
      </main>
    </>
  );
}

function Stat({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-cocoa p-3">
      <div className={`text-2xl font-bold ${tone ?? ""}`}>{value}</div>
      <div className="text-xs text-on-dark-muted">{label}</div>
    </div>
  );
}

function DesktopStat({
  label,
  value,
  chip,
}: {
  label: string;
  value: number;
  chip: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-1 px-[18px] py-4">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <span className="font-serif text-[30px] leading-none font-bold">{value}</span>
      <span className="self-start">{chip}</span>
    </Card>
  );
}

function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-[52px] items-center justify-center border-b-[3px] text-[15px] font-semibold no-underline ${active ? "border-gold text-espresso" : "border-transparent text-muted"}`}
    >
      {children}
    </Link>
  );
}

function DesktopTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`mr-5 inline-flex items-center border-b-2 px-1 py-3 text-sm font-semibold no-underline ${active ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`}
    >
      {children}
    </Link>
  );
}
