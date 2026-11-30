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
            className="object-cover transition-transform duration-[800ms] group-hover:scale-105"
          />
        )}
      </span>
      <span className="text-xs tracking-[0.12em] text-muted">{story.label}</span>
      <span className="text-[19px] leading-[1.45] transition-colors duration-300 group-hover:text-gold-text">
        {story.title}
      </span>
      <span className="-translate-x-2.5 text-[13px] font-semibold text-gold-text opacity-0 transition-[opacity,transform] duration-[350ms] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 max-md:translate-x-0 max-md:opacity-100">
        Read the story →
      </span>
    </Link>
  );
}
