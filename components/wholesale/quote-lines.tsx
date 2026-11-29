import { Table, Td, Th } from "@/components/ui/table";
import { formatRupeesExact } from "@/lib/format";

type Line = {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  unitPrice: number | null;
  lineTotal: number | null;
};

function perUnit(unit: string | null) {
  if (!unit) return "";
  const single = unit.endsWith("s") ? unit.slice(0, -1) : unit;
  return ` / ${single}`;
}

export function QuoteLinesTable({ lines, priced }: { lines: Line[]; priced: boolean }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Product</Th>
          <Th>Qty</Th>
          <Th>Unit price</Th>
          <Th>Line total</Th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.id}>
            <Td className="font-semibold">{l.name}</Td>
            <Td>
              {l.quantity} {l.unit ?? ""}
            </Td>
            <Td>
              {priced && l.unitPrice != null
                ? `${formatRupeesExact(l.unitPrice)}${perUnit(l.unit)}`
                : "—"}
            </Td>
            <Td>{priced && l.lineTotal != null ? formatRupeesExact(l.lineTotal) : "—"}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
