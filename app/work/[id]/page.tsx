import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { WorkHeading, WorkHistory, WorkInstructions } from "@/components/work/work-parts";
import { WorkUpdateForm } from "@/components/work/work-update-form";
import { requireStaffPage } from "@/lib/auth/staff";
import { getMyWorkItem } from "@/lib/services/work";

export const instant = false;

export const metadata: Metadata = { title: "Work detail" };

export default async function WorkDetailPage({ params }: PageProps<"/work/[id]">) {
  const staff = await requireStaffPage();
  const { id } = await params;
  const item = await getMyWorkItem(id, staff.id);
  if (!item) notFound();

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col">
      <header className="flex items-center gap-1 border-b border-line bg-card p-2">
        <Link
          href="/work"
          aria-label="Back to my works"
          className="inline-flex min-h-11 items-center px-2.5 text-espresso"
        >
          <Icon name="chevronLeft" />
        </Link>
        <span className="font-bold">Work detail</span>
      </header>

      <main className="flex flex-col gap-4 px-4 pt-[18px] pb-40">
        <WorkHeading item={item} />
        <Card className="p-4">
          <WorkInstructions item={item} />
        </Card>
        <Card className="p-4">
          <WorkUpdateForm workId={item.id} status={item.status} layout="phone" />
        </Card>
        <Card className="flex flex-col gap-2.5 p-4">
          <h2 className="font-sans text-base font-bold">History</h2>
          <WorkHistory item={item} staffId={staff.id} />
        </Card>
      </main>
    </div>
  );
}
