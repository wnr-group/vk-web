import { ButtonLink } from "@/components/ui/button";
import { Kicker } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-cream px-6 py-24 text-center">
      <Kicker>404</Kicker>
      <h1 className="text-4xl">This page does not exist.</h1>
      <p className="text-muted">The link may be old, or the page may have moved.</p>
      <ButtonLink href="/" variant="gold" className="mt-4">
        Back to home
      </ButtonLink>
    </main>
  );
}
