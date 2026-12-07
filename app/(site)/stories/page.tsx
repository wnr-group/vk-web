import type { Metadata } from "next";
import { StoryCard } from "@/components/site/story-card";
import { Container, Kicker } from "@/components/ui/primitives";
import { listPublishedStories } from "@/lib/services/stories";

export const metadata: Metadata = {
  title: "From the Workshop",
  description: "Stories, guides and craft notes from the Lakshmi Wood Carvings workshop in Chennai.",
};

export default async function StoriesPage() {
  const stories = await listPublishedStories();
  return (
    <Container className="flex flex-col gap-8 pt-12 pb-[88px]">
      <div className="flex flex-col gap-2 text-center">
        <Kicker>Stories &amp; guides</Kicker>
        <h1 className="text-[34px] sm:text-[42px]">From the Workshop</h1>
        <p className="text-muted">
          How we carve, what wood to choose, and the people behind the work.
        </p>
      </div>
      {stories.length === 0 ? (
        <p className="text-center text-muted">The first stories are being written.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
          {stories.map((s) => (
            <StoryCard key={s.slug} story={s} />
          ))}
        </div>
      )}
    </Container>
  );
}
