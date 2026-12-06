"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function PendingPayment({ orderNo }: { orderNo: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 5000);
    const stop = window.setTimeout(() => window.clearInterval(timer), 60000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [router]);

  return (
    <Card className="max-w-lg space-y-4 p-8">
      <h1 className="text-2xl font-bold">Checking your payment</h1>
      <p>
        We’re waiting for Razorpay to confirm payment for order {orderNo}. Please avoid paying again.
        If the bank shows a debit and this page stays pending, contact VK with your order number.
      </p>
      <Button onClick={() => router.refresh()}>Check payment status</Button>
    </Card>
  );
}
