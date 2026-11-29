import { Icon } from "@/components/ui/icons";

export function SearchField({
  label,
  placeholder,
  defaultValue,
  name = "q",
}: {
  label: string;
  placeholder: string;
  defaultValue?: string;
  name?: string;
}) {
  return (
    <label className="relative max-w-[360px] flex-[1_1_260px]">
      <span className="sr-only">{label}</span>
      <Icon name="search" className="absolute top-2.5 left-3 text-muted" />
      <input
        name={name}
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="block min-h-10 w-full rounded-lg border border-input-line bg-white py-2 pr-3 pl-[42px] text-sm outline-none focus-visible:border-gold"
      />
    </label>
  );
}
