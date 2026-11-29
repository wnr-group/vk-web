import Image from "next/image";
import Link from "next/link";
import type { StoryCard as Story } from "@/lib/services/stories";

export function StoryCard({ story }: { story: Story }) {
  return (
    <Link
      href={`/stories/${story.slug}`}
      className="group flex flex-col gap-3.5 text-espresso no-underline"
    >
      <span className="relative block h-[230px] overflow-hidden rounded-lg bg-linen">
        {story.coverUrl && (
          <Image
            src={story.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 400px, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
      </span>
      <span className="text-xs tracking-[0.12em] text-muted">{story.label}</span>
      <span className="text-[19px] leading-[1.45] transition-colors group-hover:text-gold-text">
        {story.title}
      </span>
      <span className="text-sm font-semibold text-gold-text">Read the story →</span>
    </Link>
  );
}
