"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { cancelPaymentAction, verifyRazorpayAction } from "@/app/(checkout)/checkout/actions";
import { Button } from "@/components/ui/button";
import { formatRupees } from "@/lib/format";
import { site } from "@/lib/site";

type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = { open: () => void };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export function RazorpayCheckout({
  token,
  keyId,
  providerOrderId,
  amount,
  orderNo,
  method,
  prefill,
  holdSeconds,
}: {
  token: string;
  keyId: string;
  providerOrderId: string;
  amount: number;
  orderNo: string;
  method: string | null;
  prefill: { name: string; email: string | null; contact: string };
  holdSeconds: number;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ready" | "verifying" | "error">("loading");
  const [message, setMessage] = useState<string | null>(null);
  const opened = useRef(false);

  const open = useCallback(() => {
    if (!window.Razorpay) return;
    const checkout = new window.Razorpay({
      key: keyId,
      amount,
      currency: "INR",
      name: site.brand,
      description: `Order ${orderNo}`,
      order_id: providerOrderId,
      prefill: { ...prefill, email: prefill.email ?? undefined, method: method ?? undefined },
      theme: { color: "#5A3420" },
      timeout: holdSeconds > 30 ? holdSeconds - 15 : undefined,
      handler: async (result: RazorpayResult) => {
        setStatus("verifying");
        try {
          const verified = await verifyRazorpayAction(token, result);
          if (verified.ok) router.replace(verified.href);
          else {
            setStatus("error");
            setMessage(verified.message);
          }
        } catch {
          router.replace(`/checkout/confirmed?o=${token}`);
        }
      },
      modal: { ondismiss: () => cancelPaymentAction(token) },
    });
    checkout.open();
    setStatus("ready");
  }, [amount, holdSeconds, keyId, method, orderNo, prefill, providerOrderId, router, token]);

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onReady={() => {
          if (opened.current) return;
          opened.current = true;
          open();
        }}
      />
      {status === "verifying" ? (
        <p role="status" className="text-sm text-muted">
          Confirming your payment…
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Complete the payment on the secure Razorpay screen. VK never sees your card details.
          </p>
          {message && (
            <p role="alert" className="text-sm text-danger">
              {message}
            </p>
          )}
          <Button block onClick={open} disabled={status === "loading"}>
            Pay {formatRupees(amount)}
          </Button>
        </>
      )}
    </>
  );
}
