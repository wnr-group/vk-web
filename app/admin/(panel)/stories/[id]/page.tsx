import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryForm } from "@/components/admin/story-form";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/staff";
import { mediaUrl } from "@/lib/media";
import { getAdminStory } from "@/lib/services/stories";
import { deleteStoryAction } from "../actions";

export const instant = false;

export const metadata: Metadata = { title: "Edit story" };

export default async function EditStoryPage({ params }: PageProps<"/admin/stories/[id]">) {
  await requireAdminPage();
  const story = await getAdminStory((await params).id);
  if (!story) notFound();
  return (
    <>
      <PageHeader
        title={story.title}
        back={{ href: "/admin/stories", label: "Stories" }}
        actions={
          <div className="flex flex-wrap gap-2">
            {story.isPublished && (
              <Link
                href={`/stories/${story.slug}`}
                target="_blank"
                className={buttonClass({ variant: "line", size: "sm" })}
              >
                View on website
              </Link>
            )}
            <form action={deleteStoryAction.bind(null, story.id)}>
              <Button type="submit" variant="danger" size="sm">
                Delete
              </Button>
            </form>
          </div>
        }
      />
      <PageBody>
        <Card className="p-5">
          <StoryForm story={{ ...story, coverUrl: mediaUrl(story.coverKey) }} />
        </Card>
      </PageBody>
    </>
  );
}
