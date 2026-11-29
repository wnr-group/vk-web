import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { ApprovalSteps, BuyerRegisterForm } from "@/components/wholesale/auth-forms";
import { listInterestOptions } from "@/lib/services/buyers";

export const metadata: Metadata = { title: "Apply for a wholesale account" };

export default async function Page() {
  const interests = await listInterestOptions();
  return (
    <Container className="flex max-w-[920px] flex-col gap-6 pt-10 pb-[88px]">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/wholesale/login">Wholesale</Link> / Apply for an account
      </nav>
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] sm:text-[40px]">Apply for a wholesale account</h1>
        <p className="text-[17px] text-muted">
          Tell us about your business. VK approves every account personally — you’ll get an email as
          soon as you can log in.
        </p>
      </div>
      <ApprovalSteps />
      <BuyerRegisterForm interests={interests} />
    </Container>
  );
}
