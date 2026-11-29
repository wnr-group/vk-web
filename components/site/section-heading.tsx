import clsx from "clsx";
import type { ReactNode } from "react";
import { ArrowPill } from "@/components/ui/arrow-pill";

export function GoldLine({ center, className }: { center?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("block h-0.5 w-[46px] bg-gold", center ? "mx-auto" : "ml-6", className)}
    />
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel = "Explore more",
  id,
}: {
  title: ReactNode;
  href?: string;
  linkLabel?: string;
  id?: string;
}) {
  return (
    <div className="mb-[26px] flex items-start justify-between gap-4">
      <div>
        <h2 id={id} className="text-[26px] font-medium sm:text-[32px]">
          {title}
        </h2>
        <GoldLine className="mt-3" />
      </div>
      {href && <ArrowPill href={href}>{linkLabel}</ArrowPill>}
    </div>
  );
}
