import type { Metadata } from "next";
import { StoryForm } from "@/components/admin/story-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/staff";

export const instant = false;

export const metadata: Metadata = { title: "New story" };

export default async function NewStoryPage() {
  await requireAdminPage();
  return (
    <>
      <PageHeader title="New story" back={{ href: "/admin/stories", label: "Stories" }} />
      <PageBody>
        <Card className="p-5">
          <StoryForm
            story={{
              id: null,
              title: "",
              slug: "",
              category: "Craft",
              readMinutes: 4,
              excerpt: "",
              body: "",
              coverKey: null,
              coverUrl: null,
              isPublished: false,
            }}
          />
        </Card>
      </PageBody>
    </>
  );
}
