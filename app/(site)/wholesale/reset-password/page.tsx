import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/staff/auth-forms";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/primitives";
import { buyerResetAction } from "../actions";

export const metadata: Metadata = { title: "Reset wholesale password" };

export default function Page({ searchParams }: PageProps<"/wholesale/reset-password">) {
  return (
    <Container className="flex max-w-[480px] pt-14 pb-24">
      <Suspense fallback={<Card className="h-80 w-full animate-pulse" />}>
        <Reset searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Reset({
  searchParams,
}: {
  searchParams: PageProps<"/wholesale/reset-password">["searchParams"];
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20)
    return (
      <Card className="flex w-full flex-col gap-3 p-6 sm:p-8">
        <h1 className="text-[26px]">Link not valid</h1>
        <p className="text-sm text-muted">This reset link is incomplete. Request a new one.</p>
        <Link href="/wholesale/forgot-password" className="font-semibold text-gold-text">
          Request a new link →
        </Link>
      </Card>
    );
  return <ResetPasswordForm token={token} action={buyerResetAction} loginHref="/wholesale/login" />;
}
