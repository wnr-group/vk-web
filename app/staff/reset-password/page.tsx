import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/staff/auth-forms";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/staff/reset-password">) {
  return (
    <Suspense fallback={<Card className="h-80 w-full animate-pulse" />}>
      <Reset searchParams={searchParams} />
    </Suspense>
  );
}

async function Reset({
  searchParams,
}: {
  searchParams: PageProps<"/staff/reset-password">["searchParams"];
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    return (
      <Card className="flex w-full flex-col gap-3 p-6 sm:p-8">
        <h1 className="text-[26px]">Link not valid</h1>
        <p className="text-sm text-muted">This reset link is incomplete. Request a new one.</p>
        <Link href="/staff/forgot-password" className="font-semibold text-gold-text">
          Request a new link →
        </Link>
      </Card>
    );
  }
  return <ResetPasswordForm token={token} />;
}
