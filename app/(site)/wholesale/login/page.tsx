import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icons";
import { Container, Kicker } from "@/components/ui/primitives";
import { BuyerLoginForm } from "@/components/wholesale/auth-forms";
import { getSiteSettings } from "@/lib/services/settings";

export const metadata: Metadata = { title: "Wholesale login" };

const PERKS = [
  {
    t: "Full wholesale range",
    d: "Browse every product with photos, specification and minimum quantity.",
  },
  {
    t: "Get Quote on any product",
    d: "Pick products and quantities, add a note, send in one request.",
  },
  { t: "Prices just for you", d: "Prices aren’t published — VK quotes each buyer individually." },
  { t: "Track every request", d: "See which quotes are new, answered, won or closed." },
];

export default async function Page({ searchParams }: PageProps<"/wholesale/login">) {
  const { images, contact } = await getSiteSettings();
  return (
    <Container className="pt-12 pb-[88px]">
      <div className="flex flex-wrap overflow-hidden rounded-xl border border-line bg-card shadow-[0_16px_40px_rgba(43,24,16,.08)]">
        <div className="flex flex-[1_1_420px] flex-col gap-5 bg-espresso px-6 py-10 text-[#E9D8BC] sm:px-11 sm:py-12">
          <Kicker onDark>VK Wholesale</Kicker>
          <h1 className="text-[30px] leading-[1.1] text-[#F3E3C3] sm:text-[36px]">
            Trade buyers get their own space
          </h1>
          <p>
            For dealers, contractors, carpenters and interior firms. Your account is separate from
            retail visitors and from VK staff.
          </p>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
            {PERKS.map((p) => (
              <li key={p.t} className="flex gap-3">
                <span className="flex size-7 flex-none items-center justify-center rounded-full bg-gold text-espresso">
                  <Icon name="check" size="s" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <strong className="text-[#F3E3C3]">{p.t}</strong>
                  <span className="text-sm">{p.d}</span>
                </span>
              </li>
            ))}
          </ul>
          {images.wholesaleLogin && (
            <div className="relative mt-auto h-40 overflow-hidden rounded-[10px]">
              <Image
                src={images.wholesaleLogin}
                alt="Stack of plywood boards"
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
        <Suspense fallback={<div className="min-h-[520px] flex-[1_1_420px]" />}>
          <LoginNotice searchParams={searchParams} phone={contact.phoneShort} />
        </Suspense>
      </div>
    </Container>
  );
}

async function LoginNotice({
  searchParams,
  phone,
}: {
  searchParams: PageProps<"/wholesale/login">["searchParams"];
  phone: string;
}) {
  const { blocked } = await searchParams;
  const notice =
    blocked === "hold"
      ? `Your account is on hold. Please contact VK on ${phone}.`
      : blocked === "expired"
        ? "Your session has ended — please log in again."
        : null;
  return <BuyerLoginForm notice={notice} />;
}
