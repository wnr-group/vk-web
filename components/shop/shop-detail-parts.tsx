import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { CHANNEL_PATHS, type ShopChannel } from "@/lib/shop";

const CHANNEL_NAMES: Record<ShopChannel, string> = {
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-Furnished",
};

export function ShopBreadcrumb({ channel, name }: { channel: ShopChannel; name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
      <Link href="/custom-made" className="text-gold-text">
        Custom-Made
      </Link>{" "}
      /{" "}
      <Link href={CHANNEL_PATHS[channel]} className="text-gold-text">
        {CHANNEL_NAMES[channel]}
      </Link>{" "}
      / <span aria-current="page">{name}</span>
    </nav>
  );
}

export function ShopDetailSkeleton() {
  return (
    <Container className="flex animate-pulse flex-wrap gap-10 pt-16 pb-24" aria-busy="true">
      <div className="h-[340px] min-w-0 flex-[1_1_480px] rounded-xl bg-line sm:h-[520px]" />
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-4">
        <div className="h-6 w-56 rounded bg-line" />
        <div className="h-10 w-4/5 rounded bg-line" />
        <div className="h-16 rounded bg-line" />
        <div className="h-48 rounded-xl bg-line" />
        <div className="h-12 rounded-lg bg-line" />
      </div>
    </Container>
  );
}
