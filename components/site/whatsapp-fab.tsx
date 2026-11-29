import { Icon } from "@/components/ui/icons";

export function WhatsAppFab({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-4 z-20 flex size-14 items-center justify-center rounded-full bg-whatsapp text-white no-underline shadow-[0_8px_24px_rgba(43,24,16,.25)] transition-colors hover:bg-whatsapp-hover sm:right-6 sm:bottom-6"
    >
      <Icon name="whatsapp" size="l" />
    </a>
  );
}
