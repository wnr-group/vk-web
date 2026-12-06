import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { cancelPaymentAction, simulateAction } from "@/app/(checkout)/checkout/actions";
import { RazorpayCheckout } from "@/components/shop/razorpay-checkout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Container } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatRupees } from "@/lib/format";
import { publicKeyId } from "@/lib/payments/provider";
import { getCheckoutForPayment } from "@/lib/services/shop";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default function Page({ params }: PageProps<"/checkout/pay/[token]">) {
  return (
    <Container className="flex justify-center pt-12 pb-[88px]">
      <Suspense
        fallback={<div className="h-80 w-full max-w-[520px] animate-pulse rounded-xl bg-line" />}
      >
        <PayView params={params} />
      </Suspense>
    </Container>
  );
}

async function PayView({ params }: { params: PageProps<"/checkout/pay/[token]">["params"] }) {
  const { token } = await params;
  const order = await getCheckoutForPayment(token);
  if (!order) notFound();
  if (order.paymentStatus === "PAID") redirect(`/checkout/confirmed?o=${token}`);
  const payment = order.payments[0];
  if (payment?.signature) redirect(`/checkout/confirmed?o=${token}`);
  if (order.paymentStatus !== "PENDING" || !payment || order.holdSecondsLeft === 0)
    redirect("/checkout?failed=1");

  const amount = formatRupees(order.total);

  return (
    <Card className="flex w-full max-w-[520px] flex-col items-center gap-4 p-8 text-center">
      <span className="text-sm text-muted">Order {order.orderNo}</span>
      <h1 className="font-serif text-[34px] font-bold text-wood">{amount}</h1>
      {payment.provider === "SIMULATOR" ? (
        <>
          <Chip tone="warn">Test payment — no real money</Chip>
          <p className="text-sm text-muted">
            Online payment runs in local test mode. Real payments open the secure Razorpay screen
            here.
          </p>
          <div className="flex w-full flex-wrap gap-3">
            <form action={simulateAction.bind(null, token, "pay")} className="flex-[1_1_180px]">
              <SubmitButton block>Pay {amount}</SubmitButton>
            </form>
            <form action={simulateAction.bind(null, token, "fail")} className="flex-[1_1_180px]">
              <SubmitButton block variant="line">
                Fail payment
              </SubmitButton>
            </form>
          </div>
        </>
      ) : (
        <RazorpayCheckout
          token={token}
          keyId={publicKeyId() ?? ""}
          providerOrderId={payment.providerOrderId}
          amount={order.total}
          orderNo={order.orderNo}
          method={payment.method}
          prefill={{
            name: order.contactName,
            email: order.contactEmail,
            contact: order.contactPhone,
          }}
          holdSeconds={order.holdSecondsLeft}
        />
      )}
      <form action={cancelPaymentAction.bind(null, token)}>
        <Button type="submit" variant="text" size="sm">
          Cancel and go back
        </Button>
      </form>
    </Card>
  );
}
