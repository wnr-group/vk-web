import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RichText } from "@/components/site/rich-text";
import { Container } from "@/components/ui/primitives";
import { formatDate } from "@/lib/dates";
import { getPublishedStory } from "@/lib/services/stories";

export async function generateMetadata({
  params,
}: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const story = await getPublishedStory((await params).slug);
  if (!story) return { title: "Story not found" };
  return {
    title: story.title,
    description: story.excerpt,
    openGraph: { images: story.coverUrl ? [story.coverUrl] : [] },
  };
}

export default function StoryPage({ params }: PageProps<"/stories/[slug]">) {
  return (
    <Suspense fallback={<Container className="h-[800px] animate-pulse py-12" aria-busy="true" />}>
      <Story params={params} />
    </Suspense>
  );
}

async function Story({ params }: { params: PageProps<"/stories/[slug]">["params"] }) {
  const story = await getPublishedStory((await params).slug);
  if (!story) notFound();
  return (
    <article>
      <Container className="flex max-w-[820px] flex-col gap-4 pt-12 pb-6">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link href="/stories">From the Workshop</Link> /{" "}
          <span aria-current="page">{story.title}</span>
        </nav>
        <span className="text-xs tracking-[0.12em] text-muted">{story.label}</span>
        <h1 className="text-[32px] leading-tight sm:text-[42px]">{story.title}</h1>
        <p className="text-[17px] text-muted">{story.excerpt}</p>
        {story.publishedAt && (
          <p className="text-sm text-muted">Published {formatDate(story.publishedAt)}</p>
        )}
      </Container>
      {story.coverUrl && (
        <Container className="max-w-[1000px]">
          <div className="relative h-[280px] overflow-hidden rounded-xl sm:h-[460px]">
            <Image
              src={story.coverUrl}
              alt=""
              fill
              priority
              sizes="1000px"
              className="object-cover"
            />
          </div>
        </Container>
      )}
      <Container className="max-w-[820px] pt-8 pb-[88px]">
        <RichText body={story.body} />
        <p className="mt-10">
          <Link href="/stories">← All stories</Link>
        </p>
      </Container>
    </article>
  );
}
