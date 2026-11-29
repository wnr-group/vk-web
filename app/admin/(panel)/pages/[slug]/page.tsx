import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageForm } from "@/components/admin/page-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/staff";
import { listLegalPages } from "@/lib/services/pages";
import { LEGAL_PAGES, type LegalSlug } from "@/lib/shop";

export const instant = false;

export const metadata: Metadata = { title: "Edit legal page" };

export default async function EditPage({ params }: PageProps<"/admin/pages/[slug]">) {
  await requireAdminPage();
  const { slug } = await params;
  if (!(slug in LEGAL_PAGES)) notFound();
  const page = (await listLegalPages()).find((p) => p.slug === slug)!;
  return (
    <>
      <PageHeader
        title={page.title}
        back={{ href: "/admin/pages", label: "Legal pages" }}
        actions={
          <Link
            href={`/${slug}`}
            target="_blank"
            className={buttonClass({ variant: "line", size: "sm" })}
          >
            View page
          </Link>
        }
      />
      <PageBody>
        <Card className="p-5">
          <PageForm slug={slug as LegalSlug} values={{ title: page.title, body: page.body }} />
        </Card>
      </PageBody>
    </>
  );
}
